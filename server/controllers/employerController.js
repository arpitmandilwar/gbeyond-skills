import mongoose from "mongoose";
import AdminActionLog from "../models/AdminActionLog.js";
import Company from "../models/Company.js";
import Internship from "../models/Internship.js";
import InternshipApplication from "../models/InternshipApplication.js";
import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { slugify, withRandomSuffix } from "../utils/companyRules.js";
import { APPLICATION_STATUSES } from "../utils/applicationRules.js";
import { LISTING_STATUSES } from "../utils/listingRules.js";
import { toCompany } from "../utils/companyResponse.js";
import { toPublicUser } from "../utils/userResponse.js";
import { validateCompanyUpdate, validateEmployerRegistration } from "../validators/employerValidator.js";
import { notifyCompanyRequest } from "../services/notificationService.js";

const EMAIL_TAKEN = "An account with this email already exists.";

// Creates the company that belongs to an employer. The slug is made once and is unique:
// if it is taken, a short random suffix is added.
async function createCompany(ownerId, fields) {
  let slug = slugify(fields.companyName);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await Company.create({ ...fields, slug, owner: ownerId });
    } catch (error) {
      if (error.code !== 11000) throw error;
      // The owner index means this employer already has a company. Anything else is a slug clash.
      if (error.keyPattern?.owner || /index: owner_1/.test(String(error.message))) {
        throw new AppError("This account already has a company profile.", 409);
      }
      slug = withRandomSuffix(slugify(fields.companyName));
    }
  }
  throw new AppError("Could not create the company profile. Please try again.", 500);
}

// POST /api/auth/register-employer
// Public. The role is fixed here ("employer"), and the verification status is always "pending".
// Neither can be chosen from the request. Like student registration, this does not log the user in.
export const registerEmployer = async (req, res) => {
  const { values, errors } = validateEmployerRegistration(req.body);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Please correct the errors and try again.", errors });
  }

  if (await User.exists({ email: values.email })) {
    return res.status(409).json({ success: false, message: EMAIL_TAKEN, errors: { email: EMAIL_TAKEN } });
  }

  let user;
  try {
    // The password is hashed by the model before it is saved.
    user = await User.create({
      fullName: values.fullName,
      email: values.email,
      phone: values.phone,
      password: values.password,
      role: "employer",
    });
  } catch (error) {
    // Two registrations with the same email at the same moment: the unique index lets only one succeed.
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: EMAIL_TAKEN, errors: { email: EMAIL_TAKEN } });
    }
    throw error;
  }

  let company;
  try {
    company = await createCompany(user._id, {
      companyName: values.companyName,
      contactEmail: values.email,
      contactPhone: values.phone,
    });
  } catch (error) {
    // Do not leave an employer account without a company behind.
    await User.deleteOne({ _id: user._id });
    throw error;
  }

  // Best effort (it never throws): every active admin is told a company is waiting for verification.
  await notifyCompanyRequest(company);

  return res.status(201).json({
    success: true,
    message: "Employer account created successfully",
    user: toPublicUser(user),
    company: toCompany(company),
  });
};

// The company of the logged-in employer. The owner always comes from the verified login (req.user),
// never from the request, so an employer can only ever reach their own company.
const findOwnCompany = (req) => Company.findOne({ owner: req.user.id });

// Real numbers for the dashboard, counted from the database. A job or internship belongs to the
// employer who created it (createdBy), so listings added by admins are never counted here. Applications
// are counted through those listings. Nothing is estimated, so an employer who has not posted anything sees 0.
const emptyByStatus = () => Object.fromEntries(LISTING_STATUSES.map((name) => [name, 0]));

async function countByStatus(Model, userId) {
  const rows = await Model.aggregate([
    { $match: { createdBy: new mongoose.Types.ObjectId(userId) } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  const counts = emptyByStatus();
  for (const row of rows) if (row._id in counts) counts[row._id] = row.count;
  return counts;
}

// Application counts by status for the employer's own listings. Every status is present, zero when unused.
async function applicationsByStatus(Model, field, ids) {
  const counts = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, 0]));
  if (ids.length === 0) return counts;
  const rows = await Model.aggregate([
    { $match: { [field]: { $in: ids } } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  for (const row of rows) if (row._id in counts) counts[row._id] = row.count;
  return counts;
}

async function getEmployerStats(userId) {
  const [jobsByStatus, internshipsByStatus, jobIds, internshipIds] = await Promise.all([
    countByStatus(Job, userId),
    countByStatus(Internship, userId),
    Job.distinct("_id", { createdBy: userId }),
    Internship.distinct("_id", { createdBy: userId }),
  ]);

  const [jobAppStatus, internshipAppStatus] = await Promise.all([
    applicationsByStatus(JobApplication, "job", jobIds),
    applicationsByStatus(InternshipApplication, "internship", internshipIds),
  ]);
  const applicationStatus = Object.fromEntries(
    APPLICATION_STATUSES.map((status) => [status, jobAppStatus[status] + internshipAppStatus[status]]),
  );
  const total = (counts) => APPLICATION_STATUSES.reduce((sum, status) => sum + counts[status], 0);
  const jobApplications = total(jobAppStatus);
  const internshipApplications = total(internshipAppStatus);

  const sum = (status) => jobsByStatus[status] + internshipsByStatus[status];
  return {
    jobsPosted: jobIds.length, // every job the employer created, drafts included
    internshipsPosted: internshipIds.length,
    draftListings: sum("draft"),
    pendingApproval: sum("pending"),
    approvedListings: sum("approved"),
    rejectedListings: sum("rejected"),
    closedListings: sum("closed"),
    jobsByStatus,
    internshipsByStatus,
    applicationsReceived: jobApplications + internshipApplications,
    jobApplications,
    internshipApplications,
    // Real counts, both kinds together. "new" means submitted and not yet looked at.
    newApplications: applicationStatus.submitted,
    underReviewApplications: applicationStatus.under_review,
    shortlistedApplications: applicationStatus.shortlisted,
    rejectedApplications: applicationStatus.rejected,
    withdrawnApplications: applicationStatus.withdrawn,
    applicationStatus,
  };
}

// The latest admin decisions about this employer's jobs and internships, newest first.
// They come from the admin action log, so "closed by an admin" is told apart from "closed by me".
async function getModerationUpdates(ownerId) {
  const rows = await AdminActionLog.find({ owner: ownerId, action: { $in: ["job_moderation", "internship_moderation"] } })
    .sort({ createdAt: -1 })
    .limit(5)
    .select("action target label to reason createdAt")
    .lean();
  return rows.map((row) => ({
    id: String(row._id),
    kind: row.action === "job_moderation" ? "job" : "internship",
    listingId: String(row.target),
    title: row.label,
    status: row.to,
    reason: row.reason || "",
    createdAt: row.createdAt,
  }));
}

// GET /api/employer/dashboard
export const getEmployerDashboard = async (req, res) => {
  const [company, stats, moderationUpdates] = await Promise.all([
    findOwnCompany(req),
    getEmployerStats(req.user.id),
    getModerationUpdates(req.user.id),
  ]);
  return res.status(200).json({
    success: true,
    user: req.user,
    company: company ? toCompany(company) : null,
    stats,
    moderationUpdates,
  });
};

// GET /api/employer/company
export const getCompany = async (req, res) => {
  const company = await findOwnCompany(req);
  if (!company) throw new AppError("You do not have a company profile yet.", 404);
  return res.status(200).json({ success: true, company: toCompany(company) });
};

// PATCH /api/employer/company
// Updates the employer's own company, or creates it if it is missing (a company name is then required).
export const updateCompany = async (req, res) => {
  const { values, errors } = validateCompanyUpdate(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.form || "Please correct the errors and try again.",
      errors,
    });
  }

  let company = await findOwnCompany(req);

  if (!company) {
    if (!values.companyName) {
      return res.status(400).json({
        success: false,
        message: "Please correct the errors and try again.",
        errors: { companyName: "Company name is required." },
      });
    }
    company = await createCompany(req.user.id, values);
    return res.status(201).json({ success: true, message: "Your company profile has been created.", company: toCompany(company) });
  }

  // Once a company has been approved, its name is locked: changing it would make the approval meaningless.
  if (
    values.companyName !== undefined &&
    values.companyName !== company.companyName &&
    company.verificationStatus === "approved"
  ) {
    return res.status(400).json({
      success: false,
      message: "The company name of an approved company cannot be changed.",
      errors: { companyName: "The company name of an approved company cannot be changed." },
    });
  }

  // verificationStatus, owner, slug and logo are never copied from the request.
  company.set(values);
  await company.save();

  return res.status(200).json({ success: true, message: "Your company profile has been saved.", company: toCompany(company) });
};