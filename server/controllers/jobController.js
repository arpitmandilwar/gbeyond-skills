import Job from "../models/Job.js";
import AppError from "../utils/AppError.js";
import { escapeRegex } from "../utils/courseRules.js";
import {
  PUBLIC_DETAIL_FIELDS,
  PUBLIC_LIST_FIELDS,
  toPublicJobDetail,
  toPublicJobSummary,
} from "../utils/jobResponse.js";
import { publicJobFilter } from "../utils/jobRules.js";
import { SORT_ORDERS, parsePublicJobQuery } from "../validators/jobQueryValidator.js";
import { SLUG_PATTERN } from "../validators/jobValidator.js";

// Applies the search and filters that both the public and the admin listing understand.
export function applyJobFilters(filter, { search, location, workMode, employmentType, experienceLevel }) {
  if (workMode) filter.workMode = workMode;
  if (employmentType) filter.employmentType = employmentType;
  if (experienceLevel) filter.experienceLevel = experienceLevel;
  // Search text is escaped, so it is always matched literally and can never act as a pattern.
  if (location) filter.location = new RegExp(escapeRegex(location), "i");
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    // Title, company or any one of the required skills.
    filter.$or = [{ title: pattern }, { companyName: pattern }, { requiredSkills: pattern }];
  }
  return filter;
}

// GET /api/jobs
export const listJobs = async (req, res) => {
  const { values, errors } = parsePublicJobQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }
  const { page, limit, sort } = values;

  // Only approved, published jobs whose deadline has not passed. Nothing a client sends can widen this.
  const baseFilter = publicJobFilter();
  const filter = applyJobFilters({ ...baseFilter }, values);

  const [total, jobs, locations] = await Promise.all([
    Job.countDocuments(filter),
    Job.find(filter)
      .select(PUBLIC_LIST_FIELDS)
      .sort(SORT_ORDERS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Job.distinct("location", baseFilter), // options for the location filter
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return res.status(200).json({
    success: true,
    jobs: jobs.map(toPublicJobSummary),
    pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
    filters: { locations: locations.sort((a, b) => a.localeCompare(b)) },
  });
};

// GET /api/jobs/:slug
export const getJobBySlug = async (req, res) => {
  const slug = req.params.slug;
  // A malformed slug can never match a job, so it is answered like any other missing job.
  if (typeof slug !== "string" || slug.length > 100 || !SLUG_PATTERN.test(slug)) {
    throw new AppError("Job not found.", 404);
  }

  const job = await Job.findOne({ slug, ...publicJobFilter() }).select(PUBLIC_DETAIL_FIELDS).lean();
  if (!job) throw new AppError("Job not found.", 404);

  return res.status(200).json({ success: true, job: toPublicJobDetail(job) });
};