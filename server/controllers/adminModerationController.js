import AdminActionLog from "../models/AdminActionLog.js";
import Company from "../models/Company.js";
import Internship from "../models/Internship.js";
import InternshipApplication from "../models/InternshipApplication.js";
import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { toAdminInternshipDetail, toAdminInternshipSummary } from "../utils/internshipResponse.js";
import { INTERNSHIP_STATUSES } from "../utils/internshipRules.js";
import { toAdminJobDetail, toAdminJobSummary } from "../utils/jobResponse.js";
import { JOB_STATUSES } from "../utils/jobRules.js";
import { ACTION_STATUS, canModerate } from "../utils/moderationRules.js";
import { parseAdminInternshipQuery } from "../validators/internshipQueryValidator.js";
import { parseAdminJobQuery } from "../validators/jobQueryValidator.js";
import { isValidId, parseModerationBody } from "../validators/moderationValidator.js";
import { applyInternshipFilters } from "./internshipController.js";
import { applyJobFilters } from "./jobController.js";
import { recordAdminAction } from "./adminUserController.js";

// Who posted a listing, for the admin: name, email and the company's verification status.
// A listing that an admin created has no employer.
async function loadPeople(items) {
  const creatorIds = [...new Set(items.map((item) => item.createdBy && String(item.createdBy)).filter(Boolean))];
  const reviewerIds = [...new Set(items.map((item) => item.reviewedBy && String(item.reviewedBy)).filter(Boolean))];
  const ids = [...new Set([...creatorIds, ...reviewerIds])];
  if (ids.length === 0) return { users: new Map(), companies: new Map() };
  const [users, companies] = await Promise.all([
    User.find({ _id: { $in: ids } }).select("fullName email role").lean(),
    Company.find({ owner: { $in: creatorIds } }).select("owner companyName verificationStatus").lean(),
  ]);
  return {
    users: new Map(users.map((user) => [String(user._id), user])),
    companies: new Map(companies.map((company) => [String(company.owner), company])),
  };
}

const employerOf = (item, people) => {
  const user = people.users.get(String(item.createdBy));
  if (!user || user.role !== "employer") return null;
  const company = people.companies.get(String(user._id));
  return {
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    companyVerificationStatus: company?.verificationStatus ?? null,
  };
};

const reviewerOf = (item, people) => {
  const user = item.reviewedBy ? people.users.get(String(item.reviewedBy)) : null;
  return user ? { id: String(user._id), fullName: user.fullName } : null;
};

// One set of handlers for jobs and for internships. Only the models, the filters and the response shapes differ.
function makeHandlers({ noun, Model, ApplicationModel, applicationField, parseQuery, applyFilters, statuses, toSummary, toDetail }) {
  const Noun = noun[0].toUpperCase() + noun.slice(1);
  const plural = `${noun}s`;
  const notFound = () => new AppError(`${Noun} not found.`, 404);
  const requireValidId = (id) => {
    if (!isValidId(id)) throw new AppError(`Invalid ${noun} ID.`, 400);
  };

  // The same response as the older admin list, with the employer, the submission date and the reviewer added.
  const summary = (item, people) => ({
    ...toSummary(item),
    submittedAt: item.createdAt,
    reviewedAt: item.reviewedAt ?? null,
    employer: employerOf(item, people),
  });

  return {
    // GET /api/admin/<plural>?status=&published=&search=&page=&limit=
    list: async (req, res) => {
      const { values, errors } = parseQuery(req.query);
      if (Object.keys(errors).length > 0) {
        return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
      }
      const { page, limit, status, published } = values;

      const filter = applyFilters({}, values);
      // Drafts are private to the employer who wrote them, so admins only see listings that were submitted.
      filter.status = status || { $ne: "draft" };
      if (published) filter.isPublished = published === "true";

      const [total, items, countRows] = await Promise.all([
        Model.countDocuments(filter),
        Model.find(filter)
          .sort({ createdAt: -1, _id: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        Model.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      ]);
      const counts = Object.fromEntries(statuses.map((name) => [name, 0]));
      for (const row of countRows) if (row._id in counts) counts[row._id] = row.count;

      const people = await loadPeople(items);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return res.status(200).json({
        success: true,
        [plural]: items.map((item) => summary(item, people)),
        counts,
        pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
      });
    },

    // GET /api/admin/<plural>/:id
    get: async (req, res) => {
      requireValidId(req.params.id);
      const item = await Model.findById(req.params.id).lean();
      if (!item) throw notFound();
      const [people, applicationCount] = await Promise.all([
        loadPeople([item]),
        ApplicationModel.countDocuments({ [applicationField]: item._id }),
      ]);
      return res.status(200).json({
        success: true,
        [noun]: { ...toDetail(item), ...summary(item, people), reviewedBy: reviewerOf(item, people), applicationCount },
      });
    },

    // PATCH /api/admin/<plural>/:id/moderation   body: { action: "approve" | "reject" | "close", reason? }
    // Nothing is deleted. Approving also publishes. Rejecting and closing always take the listing down.
    moderate: async (req, res) => {
      requireValidId(req.params.id);
      const { action, reason, errors } = parseModerationBody(req.body);
      if (Object.keys(errors).length > 0) {
        return res.status(400).json({ success: false, message: errors.form || errors.action || errors.reason, errors });
      }

      const item = await Model.findById(req.params.id).lean();
      if (!item) throw notFound();
      if (item.status === "draft") {
        throw new AppError(`This ${noun} is still a draft. The employer has not submitted it for approval.`, 409);
      }

      const target = ACTION_STATUS[action];
      const previousStatus = item.status; // read before the update, so the log is always right
      if (previousStatus === target) throw new AppError(`This ${noun} is already ${target}.`, 409);
      if (!canModerate(previousStatus, target)) {
        throw new AppError(`A ${previousStatus} ${noun} cannot be ${target}. Choose another action.`, 409);
      }
      if (target === "approved" && new Date(item.applicationDeadline).getTime() < Date.now()) {
        throw new AppError(`The application deadline has passed. The employer must set a new deadline before this ${noun} can be approved.`, 409);
      }

      // One atomic step that only applies if the status is still what we just read.
      const updated = await Model.findOneAndUpdate(
        { _id: item._id, status: previousStatus },
        {
          $set: {
            status: target,
            isPublished: target === "approved",
            moderationNote: reason,
            reviewedAt: new Date(),
            reviewedBy: req.user.id,
          },
        },
        { new: true },
      ).lean();
      if (!updated) throw new AppError(`This ${noun} was just changed. Please refresh and try again.`, 409);

      await recordAdminAction({
        admin: req.user.id,
        action: `${noun}_moderation`,
        targetType: noun,
        target: updated._id,
        owner: updated.createdBy ?? null,
        label: String(updated.title ?? "").slice(0, 200),
        from: previousStatus,
        to: target,
        reason,
      });

      const messages = {
        approved: `${Noun} approved and published.`,
        rejected: `${Noun} rejected. The employer can see your reason.`,
        closed: `${Noun} closed. Students can no longer apply.`,
      };
      const [people, applicationCount] = await Promise.all([
        loadPeople([updated]),
        ApplicationModel.countDocuments({ [applicationField]: updated._id }),
      ]);
      return res.status(200).json({
        success: true,
        message: messages[target],
        [noun]: { ...toDetail(updated), ...summary(updated, people), reviewedBy: reviewerOf(updated, people), applicationCount },
      });
    },
  };
}

export const jobModeration = makeHandlers({
  noun: "job",
  Model: Job,
  ApplicationModel: JobApplication,
  applicationField: "job",
  parseQuery: parseAdminJobQuery,
  applyFilters: applyJobFilters,
  statuses: JOB_STATUSES,
  toSummary: toAdminJobSummary,
  toDetail: toAdminJobDetail,
});

export const internshipModeration = makeHandlers({
  noun: "internship",
  Model: Internship,
  ApplicationModel: InternshipApplication,
  applicationField: "internship",
  parseQuery: parseAdminInternshipQuery,
  applyFilters: applyInternshipFilters,
  statuses: INTERNSHIP_STATUSES,
  toSummary: toAdminInternshipSummary,
  toDetail: toAdminInternshipDetail,
});