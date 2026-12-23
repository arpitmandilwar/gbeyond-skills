import Company from "../models/Company.js";
import Internship from "../models/Internship.js";
import Job from "../models/Job.js";
import AppError from "../utils/AppError.js";
import { toAdminInternshipDetail, toAdminInternshipSummary } from "../utils/internshipResponse.js";
import { toAdminJobDetail, toAdminJobSummary } from "../utils/jobResponse.js";
import { EMPLOYER_ACTIONS, LISTING_STATUSES, LOCKED_FIELDS, nextStatusForSave } from "../utils/listingRules.js";
import { EDITABLE_FIELDS as INTERNSHIP_FIELDS, validateInternshipInput } from "../validators/internshipValidator.js";
import { validateJobInput } from "../validators/jobValidator.js";
import { notifyListingRequest } from "../services/notificationService.js";

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const MAX_SEARCH = 100;

// The content fields an employer's save may write (the admin fields minus the locked ones).
const JOB_FIELDS = [
  "title", "description", "responsibilities", "requirements", "requiredSkills", "location", "workMode",
  "employmentType", "experienceLevel", "minExperience", "maxExperience", "salaryMin", "salaryMax",
  "salaryCurrency", "applicationDeadline", "vacancies", "applicationUrl", "benefits",
];
const INTERNSHIP_CONTENT_FIELDS = INTERNSHIP_FIELDS.filter((key) => !LOCKED_FIELDS.includes(key));

const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const invalid = (res, errors) =>
  res.status(400).json({ success: false, message: errors.form || "Please correct the errors and try again.", errors });

// Reads page, limit, status and search from the query string. Anything odd is a 400, never a crash.
function parseListQuery(query) {
  const errors = {};
  const one = (value) => (typeof value === "string" ? value.trim() : value === undefined ? "" : null);

  const page = one(query.page) === "" ? 1 : Number(one(query.page));
  const limit = one(query.limit) === "" ? DEFAULT_LIMIT : Number(one(query.limit));
  if (!Number.isInteger(page) || page < 1 || page > 100000) errors.page = "Page must be a whole number of 1 or more.";
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) errors.limit = `Limit must be a whole number from 1 to ${MAX_LIMIT}.`;

  const status = one(query.status);
  if (status === null || (status !== "" && !LISTING_STATUSES.includes(status))) {
    errors.status = `Status must be one of: ${LISTING_STATUSES.join(", ")}.`;
  }
  const search = one(query.search);
  if (search === null || search.length > MAX_SEARCH) errors.search = `Search must be text of up to ${MAX_SEARCH} characters.`;

  return { values: { page, limit, status: status || "", search: search || "" }, errors };
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// One set of handlers for jobs and for internships. Only the model, the validator and the field list differ.
function makeHandlers({ Model, noun, plural, validate, contentFields, toSummary, toDetail }) {
  const Noun = noun[0].toUpperCase() + noun.slice(1);
  const notFound = () => new AppError(`${Noun} not found.`, 404);
  const requireValidId = (id) => {
    if (typeof id !== "string" || !OBJECT_ID.test(id)) throw new AppError(`Invalid ${noun} ID.`, 400);
  };

  // The company of the logged-in employer. The company is never taken from the request.
  async function requireOwnCompany(req) {
    const company = await Company.findOne({ owner: req.user.id }).lean();
    if (!company) throw new AppError(`Create your company profile before posting a ${noun}.`, 409);
    return company;
  }

  async function uniqueSlug(base) {
    for (let n = 1; n <= 50; n += 1) {
      const suffix = n === 1 ? "" : `-${n}`;
      const candidate = `${base.slice(0, 100 - suffix.length).replace(/-+$/, "")}${suffix}`;
      if (!(await Model.exists({ slug: candidate }))) return candidate;
    }
    throw new AppError("Could not create a unique address. Please change the title.", 409);
  }

  // Reads the body: the action, the locked-field check, the company details and the shared validator.
  function readBody(body, company) {
    if (!isPlainObject(body)) return { errors: { form: `Send the ${noun} as a JSON object.` } };
    const { action = "draft", ...rest } = body;
    if (typeof action !== "string" || !EMPLOYER_ACTIONS.includes(action)) {
      return { errors: { form: `Action must be one of: ${EMPLOYER_ACTIONS.join(", ")}.` } };
    }
    const locked = Object.keys(rest).filter((key) => LOCKED_FIELDS.includes(key));
    if (locked.length > 0) {
      return { errors: { form: `These fields cannot be set: ${locked.join(", ")}. They come from your company.` } };
    }

    const result = validate({ ...rest, companyName: company.companyName, companyLogo: company.logo || "" });
    return { action, values: result.values, errors: result.errors };
  }

  // The deadline must be in the future when it is new or changed, and always when the listing is submitted.
  function deadlineError(values, previousDeadline, nextStatus) {
    const time = values.applicationDeadline.getTime();
    const changed = !previousDeadline || previousDeadline.getTime() !== time;
    if ((changed || nextStatus === "pending") && time <= Date.now()) {
      return "The application deadline must be in the future.";
    }
    return "";
  }

  const savedMessage = (status, verb) =>
    status === "pending"
      ? `${Noun} ${verb} and sent for admin approval. It stays hidden until it is approved.`
      : `${Noun} ${verb} as a draft. Only you can see it.`;

  return {
    // POST
    create: async (req, res) => {
      const company = await requireOwnCompany(req);
      const { action, values, errors } = readBody(req.body, company);
      if (Object.keys(errors).length > 0) return invalid(res, errors);

      const status = nextStatusForSave(null, action);
      const deadline = deadlineError(values, null, status);
      if (deadline) return invalid(res, { applicationDeadline: deadline });

      values.slug = await uniqueSlug(values.slug);

      let item;
      try {
        // status and isPublished are set here, never by the request. createdBy is the logged-in employer.
        item = await Model.create({ ...values, status, isPublished: false, createdBy: req.user.id });
      } catch (error) {
        if (error.code === 11000) throw new AppError("Please try again.", 409);
        throw error;
      }
      // Best effort (it never throws): a listing sent for approval alerts the admins.
      if (item.status === "pending") await notifyListingRequest(noun, item);
      return res.status(201).json({ success: true, message: savedMessage(status, "created"), [noun]: toDetail(item.toObject()) });
    },

    // GET
    list: async (req, res) => {
      const { values, errors } = parseListQuery(req.query);
      if (Object.keys(errors).length > 0) {
        return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
      }
      const { page, limit, status, search } = values;

      // Only the employer's own listings can ever be matched.
      const mine = { createdBy: req.user.id };
      const filter = { ...mine };
      if (status) filter.status = status;
      if (search) filter.title = { $regex: escapeRegex(search), $options: "i" };

      const [total, items, ...countRows] = await Promise.all([
        Model.countDocuments(filter),
        Model.find(filter).sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        ...LISTING_STATUSES.map((name) => Model.countDocuments({ ...mine, status: name })),
      ]);
      const counts = Object.fromEntries(LISTING_STATUSES.map((name, index) => [name, countRows[index]]));
      counts.all = Object.values(counts).reduce((sum, value) => sum + value, 0);

      const totalPages = Math.max(1, Math.ceil(total / limit));
      return res.status(200).json({
        success: true,
        [plural]: items.map(toSummary),
        counts,
        pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
      });
    },

    // GET /:id  (somebody else's listing answers exactly like one that does not exist)
    get: async (req, res) => {
      requireValidId(req.params.id);
      const item = await Model.findOne({ _id: req.params.id, createdBy: req.user.id }).lean();
      if (!item) throw notFound();
      return res.status(200).json({ success: true, [noun]: toDetail(item) });
    },

    // PUT /:id
    update: async (req, res) => {
      requireValidId(req.params.id);
      const company = await requireOwnCompany(req);

      const item = await Model.findOne({ _id: req.params.id, createdBy: req.user.id });
      if (!item) throw notFound();
      if (item.status === "closed") throw new AppError(`A closed ${noun} cannot be edited.`, 409);

      const { action, values, errors } = readBody(req.body, company);
      if (Object.keys(errors).length > 0) return invalid(res, errors);

      const previousStatus = item.status;

      const nextStatus = nextStatusForSave(item.status, action);
      if (!nextStatus) {
        throw new AppError(`An approved ${noun} cannot go back to a draft. Submit it again for approval, or close it.`, 409);
      }
      const deadline = deadlineError(values, item.applicationDeadline, nextStatus);
      if (deadline) return invalid(res, { applicationDeadline: deadline });

      // Only content fields are copied. The slug (public address), creator and moderation fields stay as they are.
      for (const key of contentFields) item[key] = values[key];
      item.companyName = company.companyName;
      item.companyLogo = company.logo || "";
      if (nextStatus !== item.status) item.status = nextStatus;
      // Anything that is not "approved" is never public.
      if (item.status !== "approved") item.isPublished = false;
      await item.save();
      // Only when it newly enters "pending" (editing a listing that is already pending does not alert again).
      if (item.status === "pending" && previousStatus !== "pending") await notifyListingRequest(noun, item);

      return res.status(200).json({ success: true, message: savedMessage(item.status, "saved"), [noun]: toDetail(item.toObject()) });
    },

    // PATCH /:id/close
    close: async (req, res) => {
      requireValidId(req.params.id);

      // One atomic step: it only matches the employer's own listing while it is not closed yet.
      const item = await Model.findOneAndUpdate(
        { _id: req.params.id, createdBy: req.user.id, status: { $ne: "closed" } },
        { $set: { status: "closed", isPublished: false } },
        { new: true }
      ).lean();

      if (!item) {
        const exists = await Model.exists({ _id: req.params.id, createdBy: req.user.id });
        if (!exists) throw notFound();
        throw new AppError(`This ${noun} is already closed.`, 409);
      }
      return res.status(200).json({ success: true, message: `${Noun} closed. Students can no longer apply.`, [noun]: toDetail(item) });
    },
  };
}

export const jobHandlers = makeHandlers({
  Model: Job,
  noun: "job",
  plural: "jobs",
  validate: validateJobInput,
  contentFields: JOB_FIELDS,
  toSummary: toAdminJobSummary,
  toDetail: toAdminJobDetail,
});

export const internshipHandlers = makeHandlers({
  Model: Internship,
  noun: "internship",
  plural: "internships",
  validate: validateInternshipInput,
  contentFields: INTERNSHIP_CONTENT_FIELDS,
  toSummary: toAdminInternshipSummary,
  toDetail: toAdminInternshipDetail,
});