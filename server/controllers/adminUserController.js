import AdminActionLog from "../models/AdminActionLog.js";
import Company from "../models/Company.js";
import Internship from "../models/Internship.js";
import InternshipApplication from "../models/InternshipApplication.js";
import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";
import User from "../models/User.js";
import { notifyFromAdminAction } from "../services/notificationService.js";
import AppError from "../utils/AppError.js";
import { ACTIVE_FILTER, INACTIVE_FILTER, MANAGEABLE_ROLES, escapeRegex } from "../utils/adminManagementRules.js";
import {
  ADMIN_USER_DETAIL_FIELDS,
  ADMIN_USER_LIST_FIELDS,
  toAdminUser,
  toAdminUserDetail,
} from "../utils/adminManagementResponse.js";
import { isValidId, parseUserQuery, parseUserStatusBody } from "../validators/adminManagementValidator.js";

const requireValidId = (id) => {
  if (!isValidId(id)) throw new AppError("Invalid user ID.", 400);
};

// Best effort: the status change has already happened, so a failed log entry must not turn it into an error.
export async function recordAdminAction(entry) {
    try {
    const log = await AdminActionLog.create(entry);
    // Company and listing decisions also tell the owner (in the app, and by email when it is on).
    // notifyFromAdminAction never throws, so the decision itself is never affected.
    await notifyFromAdminAction(log);
  } catch (error) {
    console.error("Could not write the admin action log:", error.message);
  }
}

// GET /api/admin/users?role=student|employer&status=active|inactive&search=&page=&limit=
// Students and employers only. Admin accounts are never listed.
export const listUsers = async (req, res) => {
  const { values, errors } = parseUserQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }

  const filter = { role: values.role ? values.role : { $in: MANAGEABLE_ROLES } };
  if (values.status === "active") Object.assign(filter, ACTIVE_FILTER);
  if (values.status === "inactive") Object.assign(filter, INACTIVE_FILTER);
  if (values.search) {
    const pattern = { $regex: escapeRegex(values.search), $options: "i" };
    filter.$or = [{ fullName: pattern }, { email: pattern }];
  }

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((values.page - 1) * values.limit)
      .limit(values.limit)
      .select(ADMIN_USER_LIST_FIELDS)
      .lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / values.limit));
  return res.status(200).json({
    success: true,
    users: users.map(toAdminUser),
    pagination: {
      page: values.page,
      limit: values.limit,
      total,
      totalPages,
      hasPreviousPage: values.page > 1,
      hasNextPage: values.page < totalPages,
    },
  });
};

// What an admin needs to know about an account, beyond the basics. Counts only, no private content.
async function loadExtras(user) {
  if (user.role === "student") {
    const [jobApplications, internshipApplications] = await Promise.all([
      JobApplication.countDocuments({ student: user._id }),
      InternshipApplication.countDocuments({ student: user._id }),
    ]);
    return { jobApplications, internshipApplications };
  }
  const [company, jobsPosted, internshipsPosted] = await Promise.all([
    Company.findOne({ owner: user._id }).select("companyName verificationStatus").lean(),
    Job.countDocuments({ createdBy: user._id, status: { $ne: "draft" } }),
    Internship.countDocuments({ createdBy: user._id, status: { $ne: "draft" } }),
  ]);
  return {
    company: company ? { id: String(company._id), companyName: company.companyName, verificationStatus: company.verificationStatus } : null,
    jobsPosted,
    internshipsPosted,
  };
}

// An admin account is not an "eligible" account here: it is neither shown nor changed.
async function findManageableUser(id) {
  const user = await User.findOne({ _id: id }).select(ADMIN_USER_DETAIL_FIELDS).lean();
  if (!user) throw new AppError("User not found.", 404);
  if (!MANAGEABLE_ROLES.includes(user.role)) throw new AppError("Admin accounts cannot be managed here.", 403);
  return user;
}

// GET /api/admin/users/:id
export const getUser = async (req, res) => {
  requireValidId(req.params.id);
  const user = await findManageableUser(req.params.id);
  return res.status(200).json({ success: true, user: toAdminUserDetail(user, await loadExtras(user)) });
};

// PATCH /api/admin/users/:id/status   body: { status: "active" | "inactive" }
// Nothing is deleted. A deactivated account keeps all its data and can be reactivated.
export const updateUserStatus = async (req, res) => {
  requireValidId(req.params.id);
  const { status, errors } = parseUserStatusBody(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: errors.status, errors });
  }
  if (String(req.params.id).toLowerCase() === String(req.user.id).toLowerCase()) {
    throw new AppError("You cannot change the status of your own account.", 400);
  }

  const user = await findManageableUser(req.params.id);
  const wasActive = user.isActive !== false;
  const willBeActive = status === "active";
  if (wasActive === willBeActive) {
    throw new AppError(`This account is already ${status}.`, 409);
  }

  // One atomic step that only applies if the status is still what we just read.
  const updated = await User.findOneAndUpdate(
    { _id: user._id, role: { $in: MANAGEABLE_ROLES }, ...(wasActive ? ACTIVE_FILTER : INACTIVE_FILTER) },
    {
      $set: willBeActive
        ? { isActive: true, deactivatedAt: null, deactivatedBy: null }
        : { isActive: false, deactivatedAt: new Date(), deactivatedBy: req.user.id },
    },
    { new: true },
  )
    .select(ADMIN_USER_DETAIL_FIELDS)
    .lean();
  if (!updated) throw new AppError("This account was just changed. Please refresh and try again.", 409);

  await recordAdminAction({
    admin: req.user.id,
    action: "user_status",
    targetType: "user",
    target: updated._id,
    from: wasActive ? "active" : "inactive",
    to: status,
  });

  return res.status(200).json({
    success: true,
    message: willBeActive ? "Account reactivated." : "Account deactivated. The user can no longer log in.",
    user: toAdminUserDetail(updated, await loadExtras(updated)),
  });
};