import Internship from "../models/Internship.js";
import InternshipApplication from "../models/InternshipApplication.js";
import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { OBJECT_ID } from "../utils/applicationRules.js";
import { toEmployerApplication, toEmployerApplicationDetail } from "../utils/employerApplicationResponse.js";
import { canTransition } from "../utils/employerApplicationRules.js";
import { parseEmployerApplicationQuery, parseStatusBody, readType } from "../validators/employerApplicationQueryValidator.js";
import { notifyApplicationStatus } from "../services/notificationService.js";

// Job and internship applications share one set of rules. This table is the only difference.
const KINDS = {
  job: { Opportunity: Job, Application: JobApplication, field: "job" },
  internship: { Opportunity: Internship, Application: InternshipApplication, field: "internship" },
};

const SELECT_OPPORTUNITY = "title companyName";
const SELECT_APPLICANT = "fullName email"; // never password, phone or anything else
const SEARCH_MATCH_LIMIT = 500;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const invalidQuery = (res, errors) =>
  res.status(400).json({ success: false, message: "Invalid query parameters.", errors });

// Ids of the opportunities this employer created. Ownership is always decided here, from the login.
const ownedIds = (kind, userId) => kind.Opportunity.distinct("_id", { createdBy: userId });

// Looks up the applicants and opportunities for a page of applications in two queries.
async function loadContext(kind, applications) {
  const studentIds = [...new Set(applications.map((a) => String(a.student)))];
  const oppIds = [...new Set(applications.map((a) => String(a[kind.field])))];
  const [students, opportunities] = await Promise.all([
    studentIds.length ? User.find({ _id: { $in: studentIds } }).select(SELECT_APPLICANT).lean() : [],
    oppIds.length ? kind.Opportunity.find({ _id: { $in: oppIds } }).select(SELECT_OPPORTUNITY).lean() : [],
  ]);
  const byId = (list) => new Map(list.map((item) => [String(item._id), item]));
  return { students: byId(students), opportunities: byId(opportunities) };
}

// Loads one application only if its opportunity belongs to the employer. Anything else is the same 404.
async function findOwnApplication(kind, id, userId) {
  const notFound = () => new AppError("Application not found.", 404);
  if (!OBJECT_ID.test(id)) throw notFound();
  const application = await kind.Application.findOne({ _id: id }).lean();
  if (!application) throw notFound();
  const opportunity = await kind.Opportunity.findOne({ _id: application[kind.field], createdBy: userId })
    .select(SELECT_OPPORTUNITY)
    .lean();
  if (!opportunity) throw notFound();
  return { application, opportunity };
}

function readSingleRequest(req) {
  const errors = {};
  const type = readType(req.query?.type ?? req.body?.type, errors, { required: true });
  if (Object.keys(errors).length > 0) throw new AppError(errors.type, 400);
  return KINDS[type] && { type, kind: KINDS[type] };
}

const paginationOf = (page, limit, total) => {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages };
};

// GET /api/employer/applications?type=job|internship&status=&opportunity=&search=&sort=&page=&limit=
export const listEmployerApplications = async (req, res) => {
  const { values, errors } = parseEmployerApplicationQuery(req.query);
  if (Object.keys(errors).length > 0) return invalidQuery(res, errors);

  const kind = KINDS[values.type];
  const owned = (await ownedIds(kind, req.user.id)).map(String);
  // Narrowing to one opportunity can only ever shrink the employer's own set, never widen it.
  const scope = values.opportunity ? owned.filter((id) => id.toLowerCase() === values.opportunity.toLowerCase()) : owned;

  const empty = () =>
    res.status(200).json({ success: true, type: values.type, applications: [], pagination: paginationOf(values.page, values.limit, 0) });
  if (scope.length === 0) return empty();

  const filter = { [kind.field]: { $in: scope } };
  if (values.status) filter.status = values.status;

  if (values.search) {
    const pattern = { $regex: escapeRegex(values.search), $options: "i" };
    const [students, titles] = await Promise.all([
      User.find({ role: "student", fullName: pattern }).select("_id").limit(SEARCH_MATCH_LIMIT).lean(),
      kind.Opportunity.find({ _id: { $in: scope }, title: pattern }).select("_id").limit(SEARCH_MATCH_LIMIT).lean(),
    ]);
    filter.$or = [
      { student: { $in: students.map((s) => s._id) } },
      { [kind.field]: { $in: titles.map((t) => t._id) } },
    ];
  }

  const direction = values.sort === "oldest" ? 1 : -1;
  const [total, applications] = await Promise.all([
    kind.Application.countDocuments(filter),
    kind.Application.find(filter)
      .sort({ appliedAt: direction, _id: direction })
      .skip((values.page - 1) * values.limit)
      .limit(values.limit)
      .lean(),
  ]);

  const context = await loadContext(kind, applications);
  return res.status(200).json({
    success: true,
    type: values.type,
    applications: applications.map((application) =>
      toEmployerApplication(application, {
        type: values.type,
        student: context.students.get(String(application.student)),
        opportunity: context.opportunities.get(String(application[kind.field])),
      }),
    ),
    pagination: paginationOf(values.page, values.limit, total),
  });
};

// GET /api/employer/applications/opportunities?type=job|internship
// The employer's own listings, for the "filter by job or internship" dropdown. Drafts cannot have applicants.
export const listApplicationOpportunities = async (req, res) => {
  const errors = {};
  const type = readType(req.query?.type, errors, { required: false });
  if (Object.keys(errors).length > 0) return invalidQuery(res, errors);
  const kind = KINDS[type];
  const items = await kind.Opportunity.find({ createdBy: req.user.id, status: { $ne: "draft" } })
    .select("title status")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return res.status(200).json({
    success: true,
    type,
    opportunities: items.map((item) => ({ id: String(item._id), title: item.title })),
  });
};

// GET /api/employer/applications/:id?type=job|internship
export const getEmployerApplication = async (req, res) => {
  const { type, kind } = readSingleRequest(req);
  const { application, opportunity } = await findOwnApplication(kind, req.params.id, req.user.id);
  const student = await User.findOne({ _id: application.student }).select(SELECT_APPLICANT).lean();
  return res.status(200).json({
    success: true,
    application: toEmployerApplicationDetail(application, { type, student, opportunity }),
  });
};

// PATCH /api/employer/applications/:id/status?type=job|internship   body: { status }
export const updateEmployerApplicationStatus = async (req, res) => {
  const { type, kind } = readSingleRequest(req);
  const { status, errors } = parseStatusBody(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: errors.status, errors });
  }

  const { application, opportunity } = await findOwnApplication(kind, req.params.id, req.user.id);

  if (application.status === "withdrawn") {
    throw new AppError("The student withdrew this application, so its status cannot be changed.", 409);
  }
  if (application.status === status) {
    throw new AppError("The application already has this status.", 409);
  }
  if (!canTransition(application.status, status)) {
    throw new AppError(`An application that is ${application.status.replace("_", " ")} cannot be moved to ${status.replace("_", " ")}.`, 409);
  }

  // One atomic step: it only applies if the status is still what we just checked. If the student
  // withdrew (or another change landed) in between, nothing is written and the employer is told.
  const updated = await kind.Application.findOneAndUpdate(
    { _id: application._id, [kind.field]: application[kind.field], status: application.status },
    { $set: { status } },
    { new: true },
  ).lean();
  if (!updated) {
    throw new AppError("This application was just changed. Please refresh and try again.", 409);
  }

  // Best effort (it never throws): only the student who owns this application is told.
  await notifyApplicationStatus({ kind: type, application: updated, status, listingTitle: opportunity.title });

  const student = await User.findOne({ _id: updated.student }).select(SELECT_APPLICANT).lean();
  return res.status(200).json({
    success: true,
    message: "Application status updated.",
    application: toEmployerApplicationDetail(updated, { type, student, opportunity }),
  });
};