import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";
import AppError from "../utils/AppError.js";
import { APPLICATION_JOB_FIELDS, toApplication, toApplicationDetail } from "../utils/applicationResponse.js";
import { WITHDRAWABLE_STATUSES } from "../utils/applicationRules.js";
import { publicJobFilter } from "../utils/jobRules.js";
import { validateApplicationInput, isValidObjectId } from "../validators/applicationValidator.js";
import { parseApplicationQuery } from "../validators/applicationQueryValidator.js";
import { notifyApplicationSubmitted } from "../services/notificationService.js";

const requireValidId = (id, message) => {
  if (!isValidObjectId(id)) throw new AppError(message, 400);
};

const alreadyApplied = () => new AppError("You have already applied for this job.", 409);
const applicationNotFound = () => new AppError("Application not found.", 404);

// POST /api/jobs/:jobId/apply
// The student is always the logged-in user (req.user, set from the verified token). The job comes
// from the address. Nothing else is trusted: the body may only contain coverLetter and resumeUrl.
export const applyToJob = async (req, res) => {
  requireValidId(req.params.jobId, "Invalid job ID.");

  const { values, errors } = validateApplicationInput(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.form || "Please correct the errors and try again.",
      errors,
    });
  }

  // Only a job the public can see is open for applications. Unpublished, rejected, closed and
  // expired jobs are all answered the same way, so nothing is revealed about jobs that are not public.
  const job = await Job.findOne({ _id: req.params.jobId, ...publicJobFilter() }).select(APPLICATION_JOB_FIELDS);
  if (!job) throw new AppError("This job is not open for applications.", 404);

  const studentId = req.user.id;

  if (await JobApplication.exists({ student: studentId, job: job._id })) throw alreadyApplied();

  let application;
  try {
    application = await JobApplication.create({
      student: studentId,
      job: job._id,
      coverLetter: values.coverLetter,
      resumeUrl: values.resumeUrl,
    });
  } catch (error) {
    // Two requests at the same moment: the unique index lets only one succeed.
    if (error.code === 11000) throw alreadyApplied();
    throw error;
  }

  application.job = job; // already loaded, so no second query
  
  // Best effort (it never throws): tells the student and the employer who owns the job.
  await notifyApplicationSubmitted({ kind: "job", application, listingId: job._id, studentId });
  return res.status(201).json({
    success: true,
    message: "Your application has been submitted.",
    application: toApplicationDetail(application),
  });
};

// GET /api/applications/my
export const listMyApplications = async (req, res) => {
  const { values, errors } = parseApplicationQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }

  const { page, limit, job, status } = values;

  // The student filter always comes from the logged-in user, never from the query string.
  const filter = { student: req.user.id };
  if (job) filter.job = job;
  if (status) filter.status = status;

  const [total, applications] = await Promise.all([
    JobApplication.countDocuments(filter),
    JobApplication.find(filter)
      .sort({ appliedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({ path: "job", select: APPLICATION_JOB_FIELDS })
      .lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return res.status(200).json({
    success: true,
    applications: applications.map(toApplication),
    pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
  });
};

// GET /api/applications/:id
export const getApplication = async (req, res) => {
  requireValidId(req.params.id, "Invalid application ID.");

  // Ownership is part of the query. Someone else's application is answered exactly like one
  // that does not exist, so its existence is never revealed.
  const application = await JobApplication.findOne({ _id: req.params.id, student: req.user.id })
    .populate({ path: "job", select: APPLICATION_JOB_FIELDS })
    .lean();
  if (!application) throw applicationNotFound();

  return res.status(200).json({ success: true, application: toApplicationDetail(application) });
};

// PATCH /api/applications/:id/withdraw
export const withdrawApplication = async (req, res) => {
  requireValidId(req.params.id, "Invalid application ID.");

  // One atomic step: it only matches the student's own application while it can still be withdrawn,
  // so two requests at the same moment cannot both succeed.
  const application = await JobApplication.findOneAndUpdate(
    { _id: req.params.id, student: req.user.id, status: { $in: WITHDRAWABLE_STATUSES } },
    { $set: { status: "withdrawn", withdrawnAt: new Date() } },
    { new: true, runValidators: true }
  )
    .populate({ path: "job", select: APPLICATION_JOB_FIELDS })
    .lean();

  if (!application) {
    const existing = await JobApplication.findOne({ _id: req.params.id, student: req.user.id }).select("status").lean();
    if (!existing) throw applicationNotFound();
    if (existing.status === "withdrawn") throw new AppError("This application has already been withdrawn.", 409);
    throw new AppError(`An application that is ${existing.status.replace("_", " ")} cannot be withdrawn.`, 409);
  }

  return res.status(200).json({
    success: true,
    message: "Your application has been withdrawn.",
    application: toApplicationDetail(application),
  });
};