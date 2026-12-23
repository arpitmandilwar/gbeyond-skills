import Company from "../models/Company.js";
import Internship from "../models/Internship.js";
import Job from "../models/Job.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { escapeRegex } from "../utils/adminManagementRules.js";
import { ADMIN_COMPANY_LIST_FIELDS, toAdminCompany, toAdminCompanyDetail } from "../utils/adminManagementResponse.js";
import { isValidId, parseCompanyQuery, parseVerificationBody } from "../validators/adminManagementValidator.js";
import { recordAdminAction } from "./adminUserController.js";

const OWNER_FIELDS = "fullName email isActive";

const requireValidId = (id) => {
  if (!isValidId(id)) throw new AppError("Invalid company ID.", 400);
};

// Listings an owner has posted, drafts excluded (drafts are private to the employer).
async function countByOwner(Model, ownerIds) {
  const counts = new Map();
  if (ownerIds.length === 0) return counts;
  const rows = await Model.aggregate([
    { $match: { createdBy: { $in: ownerIds }, status: { $ne: "draft" } } },
    { $group: { _id: "$createdBy", count: { $sum: 1 } } },
  ]);
  for (const row of rows) counts.set(String(row._id), row.count);
  return counts;
}

// GET /api/admin/companies?status=pending|approved|rejected&search=&page=&limit=
export const listCompanies = async (req, res) => {
  const { values, errors } = parseCompanyQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }

  const filter = {};
  if (values.status) filter.verificationStatus = values.status;
  if (values.search) {
    const pattern = { $regex: escapeRegex(values.search), $options: "i" };
    const owners = await User.find({ role: "employer", $or: [{ fullName: pattern }, { email: pattern }] })
      .select("_id")
      .limit(500)
      .lean();
    filter.$or = [{ companyName: pattern }, { contactEmail: pattern }, { owner: { $in: owners.map((user) => user._id) } }];
  }

  const [total, companies] = await Promise.all([
    Company.countDocuments(filter),
    Company.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((values.page - 1) * values.limit)
      .limit(values.limit)
      .select(ADMIN_COMPANY_LIST_FIELDS)
      .lean(),
  ]);

  const ownerIds = companies.map((company) => company.owner);
  const [owners, jobCounts, internshipCounts] = await Promise.all([
    ownerIds.length ? User.find({ _id: { $in: ownerIds } }).select(OWNER_FIELDS).lean() : [],
    countByOwner(Job, ownerIds),
    countByOwner(Internship, ownerIds),
  ]);
  const ownerById = new Map(owners.map((user) => [String(user._id), user]));

  const totalPages = Math.max(1, Math.ceil(total / values.limit));
  return res.status(200).json({
    success: true,
    companies: companies.map((company) =>
      toAdminCompany(company, {
        ownerUser: ownerById.get(String(company.owner)),
        totalJobs: jobCounts.get(String(company.owner)) ?? 0,
        totalInternships: internshipCounts.get(String(company.owner)) ?? 0,
      }),
    ),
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

async function buildDetail(company) {
  const [ownerUser, jobCounts, internshipCounts, reviewer] = await Promise.all([
    User.findOne({ _id: company.owner }).select(OWNER_FIELDS).lean(),
    countByOwner(Job, [company.owner]),
    countByOwner(Internship, [company.owner]),
    company.verificationReviewedBy ? User.findOne({ _id: company.verificationReviewedBy }).select("fullName").lean() : null,
  ]);
  return toAdminCompanyDetail(
    company,
    {
      ownerUser,
      totalJobs: jobCounts.get(String(company.owner)) ?? 0,
      totalInternships: internshipCounts.get(String(company.owner)) ?? 0,
    },
    reviewer,
  );
}

// GET /api/admin/companies/:id
export const getCompany = async (req, res) => {
  requireValidId(req.params.id);
  const company = await Company.findOne({ _id: req.params.id }).lean();
  if (!company) throw new AppError("Company not found.", 404);
  return res.status(200).json({ success: true, company: await buildDetail(company) });
};

// PATCH /api/admin/companies/:id/verification   body: { status: "pending"|"approved"|"rejected", reason }
// Only an admin reaches this route. The reviewing admin and the time are stored with the decision.
export const updateCompanyVerification = async (req, res) => {
  requireValidId(req.params.id);
  const { status, reason, errors } = parseVerificationBody(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: Object.values(errors)[0], errors });
  }

  const company = await Company.findOne({ _id: req.params.id }).lean();
  if (!company) throw new AppError("Company not found.", 404);
  if (company.verificationStatus === status && (status !== "rejected" || (company.verificationReason || "") === reason)) {
    throw new AppError(`This company is already ${status}.`, 409);
  }

  const previousStatus = company.verificationStatus;

  // One atomic step that only applies if the status is still what we just read.
  const updated = await Company.findOneAndUpdate(
    { _id: company._id, verificationStatus: previousStatus },
    {
      $set: {
        verificationStatus: status,
        verificationReason: reason,
        verificationReviewedAt: new Date(),
        verificationReviewedBy: req.user.id,
      },
    },
    { new: true },
  ).lean();
  if (!updated) throw new AppError("This company was just changed. Please refresh and try again.", 409);

  await recordAdminAction({
    admin: req.user.id,
    action: "company_verification",
    targetType: "company",
    target: updated._id,
    owner: updated.owner ?? null,
    label: String(updated.companyName ?? "").slice(0, 200),
    from: previousStatus,
    to: status,
    reason,
  });

  const messages = {
    approved: "Company approved.",
    rejected: "Company rejected. The employer can see your reason.",
    pending: "Company moved back to pending review.",
  };
  return res.status(200).json({ success: true, message: messages[status], company: await buildDetail(updated) });
};