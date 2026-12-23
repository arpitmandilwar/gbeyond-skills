import Internship from "../models/Internship.js";
import InternshipApplication from "../models/InternshipApplication.js";
import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { escapeRegex } from "../utils/adminManagementRules.js";
import {
  ADMIN_APPLICATION_DETAIL_FIELDS,
  ADMIN_APPLICATION_LIST_FIELDS,
  ADMIN_OPPORTUNITY_DETAIL_FIELDS,
  ADMIN_OPPORTUNITY_LIST_FIELDS,
  ADMIN_STUDENT_DETAIL_FIELDS,
  ADMIN_STUDENT_LIST_FIELDS,
  toAdminApplication,
} from "../utils/adminApplicationResponse.js";
import { APPLICATION_TYPES } from "../utils/moderationRules.js";
import { isValidId, parseAdminApplicationQuery } from "../validators/moderationValidator.js";

// Job applications and internship applications live in two collections that look the same.
const KINDS = {
  job: { Application: JobApplication, Opportunity: Job, field: "job" },
  internship: { Application: InternshipApplication, Opportunity: Internship, field: "internship" },
};

// Search looks at the applicant (name, email) and at the opportunity (title, company).
async function buildFilter(kind, { status, search }) {
  const { Opportunity, field } = KINDS[kind];
  const filter = {};
  if (status) filter.status = status;
  if (search) {
    const pattern = { $regex: escapeRegex(search), $options: "i" };
    const [students, opportunities] = await Promise.all([
      User.find({ role: "student", $or: [{ fullName: pattern }, { email: pattern }] }).select("_id").limit(500).lean(),
      Opportunity.find({ $or: [{ title: pattern }, { companyName: pattern }] }).select("_id").limit(500).lean(),
    ]);
    filter.$or = [
      { student: { $in: students.map((row) => row._id) } },
      { [field]: { $in: opportunities.map((row) => row._id) } },
    ];
  }
  return filter;
}

async function readRows(kind, filter, sort, skip, take) {
  const { Application } = KINDS[kind];
  const order = sort === "oldest" ? 1 : -1;
  const [total, rows] = await Promise.all([
    Application.countDocuments(filter),
    Application.find(filter)
      .sort({ appliedAt: order, _id: order })
      .skip(skip)
      .limit(take)
      .select(ADMIN_APPLICATION_LIST_FIELDS)
      .lean(),
  ]);
  return { total, rows: rows.map((row) => ({ row, type: kind })) };
}

// GET /api/admin/applications?type=job|internship&status=&search=&sort=newest|oldest&page=&limit=
// Read only. Admins can look, but never change an employer's decision about an application.
export const listApplications = async (req, res) => {
  const { values, errors } = parseAdminApplicationQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }
  const { page, limit, type, sort } = values;
  const kinds = type ? [type] : APPLICATION_TYPES;

  const filters = Object.fromEntries(await Promise.all(kinds.map(async (kind) => [kind, await buildFilter(kind, values)])));

  let total = 0;
  let picked;
  if (kinds.length === 1) {
    const result = await readRows(kinds[0], filters[kinds[0]], sort, (page - 1) * limit, limit);
    total = result.total;
    picked = result.rows;
  } else {
    // Both lists are read up to the end of the requested page, then merged by date.
    const results = await Promise.all(kinds.map((kind) => readRows(kind, filters[kind], sort, 0, page * limit)));
    total = results.reduce((sum, result) => sum + result.total, 0);
    const direction = sort === "oldest" ? 1 : -1;
    picked = results
      .flatMap((result) => result.rows)
      .sort((a, b) => {
        const diff = new Date(a.row.appliedAt).getTime() - new Date(b.row.appliedAt).getTime();
        if (diff !== 0) return diff * direction;
        return String(a.row._id) < String(b.row._id) ? -direction : direction;
      })
      .slice((page - 1) * limit, page * limit);
  }

  const studentIds = [...new Set(picked.map(({ row }) => String(row.student)))];
  const people = studentIds.length
    ? await User.find({ _id: { $in: studentIds } }).select(ADMIN_STUDENT_LIST_FIELDS).lean()
    : [];
  const studentById = new Map(people.map((user) => [String(user._id), user]));

  const items = {};
  await Promise.all(
    kinds.map(async (kind) => {
      const ids = [...new Set(picked.filter((entry) => entry.type === kind).map(({ row }) => String(row[KINDS[kind].field])))];
      const rows = ids.length ? await KINDS[kind].Opportunity.find({ _id: { $in: ids } }).select(ADMIN_OPPORTUNITY_LIST_FIELDS).lean() : [];
      items[kind] = new Map(rows.map((row) => [String(row._id), row]));
    }),
  );

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return res.status(200).json({
    success: true,
    applications: picked.map(({ row, type: kind }) =>
      toAdminApplication(row, kind, {
        student: studentById.get(String(row.student)),
        item: items[kind].get(String(row[KINDS[kind].field])),
      }),
    ),
    pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
  });
};

// GET /api/admin/applications/:id?type=job|internship
// The type is needed because jobs and internships keep their applications in separate collections.
export const getApplication = async (req, res) => {
  if (!isValidId(req.params.id)) throw new AppError("Invalid application ID.", 400);
  const type = typeof req.query?.type === "string" ? req.query.type.trim() : "";
  if (!APPLICATION_TYPES.includes(type)) throw new AppError(`type must be one of: ${APPLICATION_TYPES.join(", ")}.`, 400);

  const { Application, Opportunity, field } = KINDS[type];
  const application = await Application.findOne({ _id: req.params.id }).select(ADMIN_APPLICATION_DETAIL_FIELDS).lean();
  if (!application) throw new AppError("Application not found.", 404);

  const [student, item] = await Promise.all([
    User.findOne({ _id: application.student }).select(ADMIN_STUDENT_DETAIL_FIELDS).lean(),
    Opportunity.findOne({ _id: application[field] }).select(ADMIN_OPPORTUNITY_DETAIL_FIELDS).lean(),
  ]);
  const employer = item?.createdBy
    ? await User.findOne({ _id: item.createdBy, role: "employer" }).select("fullName email").lean()
    : null;

  return res.status(200).json({
    success: true,
    application: {
      ...toAdminApplication(application, type, { student, item, detailed: true }),
      employer: employer ? { id: String(employer._id), fullName: employer.fullName, email: employer.email } : null,
    },
  });
};