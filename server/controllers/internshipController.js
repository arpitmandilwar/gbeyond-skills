import Internship from "../models/Internship.js";
import AppError from "../utils/AppError.js";
import { escapeRegex } from "../utils/courseRules.js";
import {
  PUBLIC_DETAIL_FIELDS,
  PUBLIC_LIST_FIELDS,
  toPublicInternshipDetail,
  toPublicInternshipSummary,
} from "../utils/internshipResponse.js";
import { DURATION_FILTERS, publicInternshipFilter } from "../utils/internshipRules.js";
import { parsePublicInternshipQuery } from "../validators/internshipQueryValidator.js";
import { SORT_ORDERS } from "../validators/jobQueryValidator.js";
import { SLUG_PATTERN } from "../validators/jobValidator.js";

// Applies the search and filters that both the public and the admin listing understand.
export function applyInternshipFilters(filter, { search, location, workMode, internshipType, pay, duration }) {
  if (workMode) filter.workMode = workMode;
  if (internshipType) filter.internshipType = internshipType;
  if (pay) filter.isPaid = pay === "paid";
  if (duration) filter.durationWeeks = DURATION_FILTERS[duration];
  // Search text is escaped, so it is always matched literally and can never act as a pattern.
  if (location) filter.location = new RegExp(escapeRegex(location), "i");
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    // Title, company or any one of the required skills.
    filter.$or = [{ title: pattern }, { companyName: pattern }, { requiredSkills: pattern }];
  }
  return filter;
}

// GET /api/internships
export const listInternships = async (req, res) => {
  const { values, errors } = parsePublicInternshipQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }
  const { page, limit, sort } = values;

  // Only approved, published internships whose deadline has not passed. Nothing a client sends can widen this.
  const baseFilter = publicInternshipFilter();
  const filter = applyInternshipFilters({ ...baseFilter }, values);

  const [total, internships, locations] = await Promise.all([
    Internship.countDocuments(filter),
    Internship.find(filter)
      .select(PUBLIC_LIST_FIELDS)
      .sort(SORT_ORDERS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Internship.distinct("location", baseFilter), // options for the location filter
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return res.status(200).json({
    success: true,
    internships: internships.map(toPublicInternshipSummary),
    pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
    filters: { locations: locations.sort((a, b) => a.localeCompare(b)) },
  });
};

// GET /api/internships/:slug
export const getInternshipBySlug = async (req, res) => {
  const slug = req.params.slug;
  // A malformed slug can never match, so it is answered like any other missing internship.
  if (typeof slug !== "string" || slug.length > 100 || !SLUG_PATTERN.test(slug)) {
    throw new AppError("Internship not found.", 404);
  }

  const item = await Internship.findOne({ slug, ...publicInternshipFilter() }).select(PUBLIC_DETAIL_FIELDS).lean();
  if (!item) throw new AppError("Internship not found.", 404);

  return res.status(200).json({ success: true, internship: toPublicInternshipDetail(item) });
};