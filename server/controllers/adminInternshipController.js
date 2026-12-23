import Internship from "../models/Internship.js";
import InternshipApplication from "../models/InternshipApplication.js";
import AppError from "../utils/AppError.js";
import { toAdminInternshipDetail, toAdminInternshipSummary } from "../utils/internshipResponse.js";
import { INTERNSHIP_STATUSES, STATUS_TRANSITIONS } from "../utils/internshipRules.js";
import { parseAdminInternshipQuery } from "../validators/internshipQueryValidator.js";
import { EDITABLE_FIELDS, validateInternshipInput } from "../validators/internshipValidator.js";
import { canChangeStatus, validateStatusInput } from "../validators/jobValidator.js";
import { applyInternshipFilters } from "./internshipController.js";
import { recordAdminAction } from "./adminUserController.js";

const OBJECT_ID = /^[a-f0-9]{24}$/i;

const requireValidId = (id) => {
  if (typeof id !== "string" || !OBJECT_ID.test(id)) throw new AppError("Invalid internship ID.", 400);
};

const notFound = () => new AppError("Internship not found.", 404);

const invalidInput = (res, errors) =>
  res.status(400).json({
    success: false,
    message: errors.form || "Please correct the errors and try again.",
    errors,
  });

const slugTaken = (res) =>
  res.status(409).json({
    success: false,
    message: "An internship with this slug already exists.",
    errors: { slug: "An internship with this slug already exists." },
  });

// A slug that the admin did not type is made unique automatically: title-company, then -2, -3, ...
async function uniqueSlug(base, excludeId) {
  for (let n = 1; n <= 50; n += 1) {
    const suffix = n === 1 ? "" : `-${n}`;
    const candidate = `${base.slice(0, 100 - suffix.length).replace(/-+$/, "")}${suffix}`;
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    if (!(await Internship.exists(query))) return candidate;
  }
  throw new AppError("Could not create a unique slug. Please type one yourself.", 409);
}

// GET /api/admin/internships
export const listAdminInternships = async (req, res) => {
  const { values, errors } = parseAdminInternshipQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }
  const { page, limit, status, published } = values;

  // Unlike the public listing, every internship is included unless a filter says otherwise.
  const filter = applyInternshipFilters({}, values);
  // Drafts are private to the employer who wrote them, so admins only see internships that were submitted.
  filter.status = status || { $ne: "draft" };
  if (published) filter.isPublished = published === "true";

  const [total, items, countRows] = await Promise.all([
    Internship.countDocuments(filter),
    Internship.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Internship.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);

  const counts = Object.fromEntries(INTERNSHIP_STATUSES.map((name) => [name, 0]));
  for (const row of countRows) if (row._id in counts) counts[row._id] = row.count;

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return res.status(200).json({
    success: true,
    internships: items.map(toAdminInternshipSummary),
    counts,
    pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
  });
};

// GET /api/admin/internships/:id
export const getAdminInternship = async (req, res) => {
  requireValidId(req.params.id);
  const item = await Internship.findById(req.params.id).lean();
  if (!item) throw notFound();
  return res.status(200).json({ success: true, internship: toAdminInternshipDetail(item) });
};

// POST /api/admin/internships
// New internships are always "pending" and unpublished. createdBy is the logged-in admin; the body
// cannot set it, or the status, because the validator refuses every field it does not know.
export const createInternship = async (req, res) => {
  const { values, errors, slugProvided } = validateInternshipInput(req.body);
  if (Object.keys(errors).length > 0) return invalidInput(res, errors);

  // A new internship with a deadline that has already passed could never be shown to students.
  if (values.applicationDeadline.getTime() <= Date.now()) {
    return invalidInput(res, { applicationDeadline: "The deadline must be in the future." });
  }

  if (slugProvided) {
    if (await Internship.exists({ slug: values.slug })) return slugTaken(res);
  } else {
    values.slug = await uniqueSlug(values.slug);
  }

  let item;
  try {
    item = await Internship.create({ ...values, createdBy: req.user.id });
  } catch (error) {
    if (error.code === 11000) return slugTaken(res); // two requests with the same slug at once
    throw error;
  }

  return res.status(201).json({
    success: true,
    message: "Internship created. It is pending until you approve and publish it.",
    internship: toAdminInternshipDetail(item.toObject()),
  });
};

// PUT /api/admin/internships/:id
export const updateInternship = async (req, res) => {
  requireValidId(req.params.id);

  const { values, errors, slugProvided } = validateInternshipInput(req.body);
  if (Object.keys(errors).length > 0) return invalidInput(res, errors);

  const item = await Internship.findById(req.params.id);
  if (!item) throw notFound();

  if (slugProvided) {
    if (await Internship.exists({ slug: values.slug, _id: { $ne: item._id } })) return slugTaken(res);
  } else {
    values.slug = await uniqueSlug(values.slug, item._id);
  }

  // The deadline may only be left in the past if it was not changed (so an expired listing can be edited).
  const unchangedDeadline = item.applicationDeadline.getTime() === values.applicationDeadline.getTime();
  if (!unchangedDeadline && values.applicationDeadline.getTime() <= Date.now()) {
    return invalidInput(res, { applicationDeadline: "The new deadline must be in the future." });
  }

  // Content fields are assigned one by one. Status, publishing and createdBy are never touched here.
  for (const key of [...EDITABLE_FIELDS, "durationWeeks"]) item[key] = values[key];

  try {
    await item.save();
  } catch (error) {
    if (error.code === 11000) return slugTaken(res);
    throw error;
  }

  return res.status(200).json({
    success: true,
    message: "Internship updated successfully.",
    internship: toAdminInternshipDetail(item.toObject()),
  });
};

// PATCH /api/admin/internships/:id/status   body: { status?, isPublished?, moderationNote? }
// Safe transitions: pending -> approved | rejected, approved -> closed | rejected,
// rejected -> pending | approved, closed -> approved. An internship is public only when it is
// approved, published and not past its deadline. Rejecting or closing always unpublishes it.
export const updateInternshipStatus = async (req, res) => {
  requireValidId(req.params.id);

  const { values, errors } = validateStatusInput(req.body);
  if (Object.keys(errors).length > 0) return invalidInput(res, errors);

  const item = await Internship.findById(req.params.id);
  if (!item) throw notFound();
  if (item.status === "draft") throw new AppError("This internship is still a draft. The employer has not submitted it for approval.", 409);

  const nextStatus = values.status ?? item.status;
  if (!canChangeStatus(item.status, nextStatus)) {
    const allowed = STATUS_TRANSITIONS[item.status].join(" or ");
    throw new AppError(`A ${item.status} internship can only become ${allowed}.`, 409);
  }

  const deadlinePassed = item.applicationDeadline.getTime() < Date.now();
  if (nextStatus === "approved" && item.status !== "approved" && deadlinePassed) {
    throw new AppError("The application deadline has passed. Edit the deadline before approving this internship.", 409);
  }

  if (values.isPublished === true && nextStatus !== "approved") {
    throw new AppError("Only an approved internship can be published.", 409);
  }
  let nextPublished = values.isPublished ?? item.isPublished;
  // Moving away from "approved" always takes the internship down.
  if (nextStatus !== item.status && nextStatus !== "approved") nextPublished = false;
  if (nextPublished && deadlinePassed) {
    throw new AppError("The application deadline has passed, so this internship cannot be published.", 409);
  }

  const previousStatus = item.status;
  if (nextStatus !== item.status) {
    item.status = nextStatus;
    item.reviewedAt = new Date();
    item.reviewedBy = req.user.id;
  }
  item.isPublished = nextPublished;
  if (values.moderationNote !== undefined) item.moderationNote = values.moderationNote;
  await item.save();

  // Recorded like every other moderation action. A failed log entry never undoes the change.
  if (previousStatus !== item.status) {
    await recordAdminAction({
      admin: req.user.id,
      action: "internship_moderation",
      targetType: "internship",
      target: item._id,
      owner: item.createdBy ?? null,
      label: String(item.title ?? "").slice(0, 200),
      from: previousStatus,
      to: item.status,
      reason: item.moderationNote ?? "",
    });
  }

  return res.status(200).json({
    success: true,
    message: `Internship is now ${item.status}${item.isPublished ? " and published" : item.status === "approved" ? " (not published)" : ""}.`,
    internship: toAdminInternshipDetail(item.toObject()),
  });
};

// DELETE /api/admin/internships/:id
export const deleteInternship = async (req, res) => {
  requireValidId(req.params.id);

  const item = await Internship.findById(req.params.id).select("title slug isPublished");
  if (!item) throw notFound();

  // A listing that visitors can see must be taken down first.
  if (item.isPublished) throw new AppError("Unpublish this internship before deleting it.", 409);

  if (await InternshipApplication.exists({ internship: item._id })) {
  throw new AppError("This internship has applications, so it cannot be deleted. Close it instead.", 409);
  }

  await item.deleteOne();
  return res.status(200).json({
    success: true,
    message: "Internship deleted.",
    internship: { id: String(item._id), title: item.title, slug: item.slug },
  });
};