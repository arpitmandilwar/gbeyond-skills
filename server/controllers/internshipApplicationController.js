import Internship from "../models/Internship.js";
import InternshipApplication from "../models/InternshipApplication.js";
import AppError from "../utils/AppError.js";
import { WITHDRAWABLE_STATUSES } from "../utils/applicationRules.js";
import { notifyApplicationSubmitted } from "../services/notificationService.js";
import {
  APPLICATION_INTERNSHIP_FIELDS,
  toInternshipApplication,
  toInternshipApplicationDetail,
} from "../utils/internshipApplicationResponse.js";
import { publicInternshipFilter } from "../utils/internshipRules.js";
import { isValidObjectId, validateApplicationInput } from "../validators/applicationValidator.js";
import { parseInternshipApplicationQuery } from "../validators/internshipApplicationQueryValidator.js";

const requireValidId = (id, message) => {
  if (!isValidObjectId(id)) throw new AppError(message, 400);
};

const alreadyApplied = () => new AppError("You have already applied for this internship.", 409);
const applicationNotFound = () => new AppError("Application not found.", 404);

// POST /api/internships/:internshipId/apply
// The student is always the logged-in user (req.user, set from the verified token). The internship comes
// from the address. Nothing else is trusted: the body may only contain coverLetter and resumeUrl.
export const applyToInternship = async (req, res) => {
  requireValidId(req.params.internshipId, "Invalid internship ID.");

  const { values, errors } = validateApplicationInput(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.form || "Please correct the errors and try again.",
      errors,
    });
  }

  // Only an internship the public can see is open for applications. Unpublished, rejected, closed and
  // expired ones are all answered the same way, so nothing is revealed about listings that are not public.
  const internship = await Internship.findOne({ _id: req.params.internshipId, ...publicInternshipFilter() }).select(
    APPLICATION_INTERNSHIP_FIELDS
  );
  if (!internship) throw new AppError("This internship is not open for applications.", 404);

  const studentId = req.user.id;

  if (await InternshipApplication.exists({ student: studentId, internship: internship._id })) throw alreadyApplied();

  let application;
  try {
    application = await InternshipApplication.create({
      student: studentId,
      internship: internship._id,
      coverLetter: values.coverLetter,
      resumeUrl: values.resumeUrl,
    });
  } catch (error) {
    // Two requests at the same moment: the unique index lets only one succeed.
    if (error.code === 11000) throw alreadyApplied();
    throw error;
  }

  application.internship = internship; // already loaded, so no second query
  
  // Best effort (it never throws): tells the student and the employer who owns the internship.
  await notifyApplicationSubmitted({ kind: "internship", application, listingId: internship._id, studentId });
  return res.status(201).json({
    success: true,
    message: "Your application has been submitted.",
    application: toInternshipApplicationDetail(application),
  });
};

// GET /api/internship-applications/my
export const listMyInternshipApplications = async (req, res) => {
  const { values, errors } = parseInternshipApplicationQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }

  const { page, limit, internship, status } = values;

  // The student filter always comes from the logged-in user, never from the query string.
  const filter = { student: req.user.id };
  if (internship) filter.internship = internship;
  if (status) filter.status = status;

  const [total, applications] = await Promise.all([
    InternshipApplication.countDocuments(filter),
    InternshipApplication.find(filter)
      .sort({ appliedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({ path: "internship", select: APPLICATION_INTERNSHIP_FIELDS })
      .lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return res.status(200).json({
    success: true,
    applications: applications.map(toInternshipApplication),
    pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
  });
};

// GET /api/internship-applications/:id
export const getInternshipApplication = async (req, res) => {
  requireValidId(req.params.id, "Invalid application ID.");

  // Ownership is part of the query. Someone else's application is answered exactly like one
  // that does not exist, so its existence is never revealed.
  const application = await InternshipApplication.findOne({ _id: req.params.id, student: req.user.id })
    .populate({ path: "internship", select: APPLICATION_INTERNSHIP_FIELDS })
    .lean();
  if (!application) throw applicationNotFound();

  return res.status(200).json({ success: true, application: toInternshipApplicationDetail(application) });
};

// PATCH /api/internship-applications/:id/withdraw
export const withdrawInternshipApplication = async (req, res) => {
  requireValidId(req.params.id, "Invalid application ID.");

  // One atomic step: it only matches the student's own application while it can still be withdrawn,
  // so two requests at the same moment cannot both succeed.
  const application = await InternshipApplication.findOneAndUpdate(
    { _id: req.params.id, student: req.user.id, status: { $in: WITHDRAWABLE_STATUSES } },
    { $set: { status: "withdrawn", withdrawnAt: new Date() } },
    { new: true, runValidators: true }
  )
    .populate({ path: "internship", select: APPLICATION_INTERNSHIP_FIELDS })
    .lean();

  if (!application) {
    const existing = await InternshipApplication.findOne({ _id: req.params.id, student: req.user.id })
      .select("status")
      .lean();
    if (!existing) throw applicationNotFound();
    if (existing.status === "withdrawn") throw new AppError("This application has already been withdrawn.", 409);
    throw new AppError(`An application that is ${existing.status.replace("_", " ")} cannot be withdrawn.`, 409);
  }

  return res.status(200).json({
    success: true,
    message: "Your application has been withdrawn.",
    application: toInternshipApplicationDetail(application),
  });
};