import Job from "../models/Job.js";
import AppError from "../utils/AppError.js";
import JobApplication from "../models/JobApplication.js";
import { toAdminJobDetail, toAdminJobSummary } from "../utils/jobResponse.js";
import { JOB_STATUSES, STATUS_TRANSITIONS } from "../utils/jobRules.js";
import { parseAdminJobQuery } from "../validators/jobQueryValidator.js";
import { canChangeStatus, validateJobInput, validateStatusInput } from "../validators/jobValidator.js";
import { applyJobFilters } from "./jobController.js";
import { recordAdminAction } from "./adminUserController.js";

const OBJECT_ID = /^[a-f0-9]{24}$/i;

const requireValidId = (id) => {
  if (typeof id !== "string" || !OBJECT_ID.test(id)) throw new AppError("Invalid job ID.", 400);
};

const jobNotFound = () => new AppError("Job not found.", 404);

const invalidInput = (res, errors) =>
  res.status(400).json({
    success: false,
    message: errors.form || "Please correct the errors and try again.",
    errors,
  });

const slugTaken = (res) =>
  res.status(409).json({
    success: false,
    message: "A job with this slug already exists.",
    errors: { slug: "A job with this slug already exists." },
  });

// A slug that the admin did not type is made unique automatically: title-company, then -2, -3, ...
async function uniqueSlug(base, excludeId) {
  for (let n = 1; n <= 50; n += 1) {
    const suffix = n === 1 ? "" : `-${n}`;
    const candidate = `${base.slice(0, 100 - suffix.length).replace(/-+$/, "")}${suffix}`;
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    if (!(await Job.exists(query))) return candidate;
  }
  throw new AppError("Could not create a unique slug. Please type one yourself.", 409);
}

// GET /api/admin/jobs
export const listAdminJobs = async (req, res) => {
  const { values, errors } = parseAdminJobQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }
  const { page, limit, status, published } = values;

  // Unlike the public listing, every job is included unless a filter says otherwise.
  const filter = applyJobFilters({}, values);
  // Drafts are private to the employer who wrote them, so admins only see jobs that were submitted.
  filter.status = status || { $ne: "draft" };
  if (published) filter.isPublished = published === "true";

  const [total, jobs, countRows] = await Promise.all([
    Job.countDocuments(filter),
    Job.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Job.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);

  const counts = Object.fromEntries(JOB_STATUSES.map((name) => [name, 0]));
  for (const row of countRows) if (row._id in counts) counts[row._id] = row.count;

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return res.status(200).json({
    success: true,
    jobs: jobs.map(toAdminJobSummary),
    counts,
    pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
  });
};

// GET /api/admin/jobs/:id
export const getAdminJob = async (req, res) => {
  requireValidId(req.params.id);
  const job = await Job.findById(req.params.id).lean();
  if (!job) throw jobNotFound();
  return res.status(200).json({ success: true, job: toAdminJobDetail(job) });
};

// POST /api/admin/jobs
// New jobs are always "pending" and unpublished. createdBy is the logged-in admin; the body
// cannot set it, or the status, because validateJobInput refuses every field it does not know.
export const createJob = async (req, res) => {
  const { values, errors, slugProvided } = validateJobInput(req.body);
  if (Object.keys(errors).length > 0) return invalidInput(res, errors);

  // A new job with a deadline that has already passed could never be shown to students.
  if (values.applicationDeadline.getTime() <= Date.now()) {
    return invalidInput(res, { applicationDeadline: "The deadline must be in the future." });
  }

  if (slugProvided) {
    if (await Job.exists({ slug: values.slug })) return slugTaken(res);
  } else {
    values.slug = await uniqueSlug(values.slug);
  }

  let job;
  try {
    job = await Job.create({ ...values, createdBy: req.user.id });
  } catch (error) {
    if (error.code === 11000) return slugTaken(res); // two requests with the same slug at once
    throw error;
  }

  return res.status(201).json({
    success: true,
    message: "Job created. It is pending until you approve and publish it.",
    job: toAdminJobDetail(job.toObject()),
  });
};

// PUT /api/admin/jobs/:id
export const updateJob = async (req, res) => {
  requireValidId(req.params.id);

  const { values, errors, slugProvided } = validateJobInput(req.body);
  if (Object.keys(errors).length > 0) return invalidInput(res, errors);

  const job = await Job.findById(req.params.id);
  if (!job) throw jobNotFound();

  if (slugProvided) {
    if (await Job.exists({ slug: values.slug, _id: { $ne: job._id } })) return slugTaken(res);
  } else {
    values.slug = await uniqueSlug(values.slug, job._id);
  }

  // The deadline may only be left in the past if it was not changed (so an expired job can be edited).
  const unchangedDeadline = job.applicationDeadline.getTime() === values.applicationDeadline.getTime();
  if (!unchangedDeadline && values.applicationDeadline.getTime() <= Date.now()) {
    return invalidInput(res, { applicationDeadline: "The new deadline must be in the future." });
  }

  // Content fields are assigned one by one. Status, publishing and createdBy are never touched here.
  for (const key of [
    "title", "slug", "companyName", "companyLogo", "description", "responsibilities", "requirements",
    "requiredSkills", "location", "workMode", "employmentType", "experienceLevel", "minExperience",
    "maxExperience", "salaryMin", "salaryMax", "salaryCurrency", "applicationDeadline", "vacancies",
    "applicationUrl", "benefits",
  ]) {
    job[key] = values[key];
  }

  try {
    await job.save();
  } catch (error) {
    if (error.code === 11000) return slugTaken(res);
    throw error;
  }

  return res.status(200).json({
    success: true,
    message: "Job updated successfully.",
    job: toAdminJobDetail(job.toObject()),
  });
};

// PATCH /api/admin/jobs/:id/status   body: { status?, isPublished?, moderationNote? }
// Safe transitions: pending -> approved | rejected, approved -> closed | rejected,
// rejected -> pending | approved, closed -> approved. A job is public only when it is approved,
// published and not past its deadline. Rejecting or closing a job always unpublishes it.
export const updateJobStatus = async (req, res) => {
  requireValidId(req.params.id);

  const { values, errors } = validateStatusInput(req.body);
  if (Object.keys(errors).length > 0) return invalidInput(res, errors);

  const job = await Job.findById(req.params.id);
  if (!job) throw jobNotFound();
    if (job.status === "draft") throw new AppError("This job is still a draft. The employer has not submitted it for approval.", 409);

  const nextStatus = values.status ?? job.status;
  if (!canChangeStatus(job.status, nextStatus)) {
    const allowed = STATUS_TRANSITIONS[job.status].join(" or ");
    throw new AppError(`A ${job.status} job can only become ${allowed}.`, 409);
  }

  const deadlinePassed = job.applicationDeadline.getTime() < Date.now();
  if (nextStatus === "approved" && job.status !== "approved" && deadlinePassed) {
    throw new AppError("The application deadline has passed. Edit the deadline before approving this job.", 409);
  }

  if (values.isPublished === true && nextStatus !== "approved") {
    throw new AppError("Only an approved job can be published.", 409);
  }
  let nextPublished = values.isPublished ?? job.isPublished;
  // Moving a job away from "approved" always takes it down.
  if (nextStatus !== job.status && nextStatus !== "approved") nextPublished = false;
  if (nextPublished && deadlinePassed) {
    throw new AppError("The application deadline has passed, so this job cannot be published.", 409);
  }

  const previousStatus = job.status;
  if (nextStatus !== job.status) {
    job.status = nextStatus;
    job.reviewedAt = new Date();
    job.reviewedBy = req.user.id;
  }
  job.isPublished = nextPublished;
  if (values.moderationNote !== undefined) job.moderationNote = values.moderationNote;
  await job.save();

  // Recorded like every other moderation action. A failed log entry never undoes the change.
  if (previousStatus !== job.status) {
    await recordAdminAction({
      admin: req.user.id,
      action: "job_moderation",
      targetType: "job",
      target: job._id,
      owner: job.createdBy ?? null,
      label: String(job.title ?? "").slice(0, 200),
      from: previousStatus,
      to: job.status,
      reason: job.moderationNote ?? "",
    });
  }

  return res.status(200).json({
    success: true,
    message: `Job is now ${job.status}${job.isPublished ? " and published" : job.status === "approved" ? " (not published)" : ""}.`,
    job: toAdminJobDetail(job.toObject()),
  });
};

// DELETE /api/admin/jobs/:id
export const deleteJob = async (req, res) => {
  requireValidId(req.params.id);

  const job = await Job.findById(req.params.id).select("title slug isPublished");
  if (!job) throw jobNotFound();

  // A job that visitors can see must be taken down first.
  if (job.isPublished) throw new AppError("Unpublish this job before deleting it.", 409);
  
  // Students may have applied. Deleting the job would leave their applications pointing at nothing.
  if (await JobApplication.exists({ job: job._id })) {
    throw new AppError("This job has applications, so it cannot be deleted. Close it instead.", 409);
  }

  await job.deleteOne();
  return res.status(200).json({
    success: true,
    message: "Job deleted.",
    job: { id: String(job._id), title: job.title, slug: job.slug },
  });
};