import Course from "../models/Course.js";
import AppError from "../utils/AppError.js";
import { COURSE_LEVELS, MAX_SLUG_LENGTH, SLUG_PATTERN, escapeRegex } from "../utils/courseRules.js";
import { COURSE_LIST_FIELDS, toCourseDetail, toCourseSummary } from "../utils/courseResponse.js";
import { parseCourseQuery } from "../validators/courseQueryValidator.js";

// GET /api/courses
export const listCourses = async (req, res) => {
  const { values, errors } = parseCourseQuery(req.query);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid query parameters.",
      errors,
    });
  }

  const { search, category, level, page, limit } = values;

  // Every value is a validated string, and the search term is escaped, so the filter can
  // only ever contain literal values. Unpublished courses are excluded here, always.
  const filter = { isPublished: true };
  if (category) filter.category = category;
  if (level) filter.level = level;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: pattern }, { shortDescription: pattern }, { description: pattern }];
  }

  const [total, courses, categories] = await Promise.all([
    Course.countDocuments(filter),
    Course.find(filter)
      .select(COURSE_LIST_FIELDS)
      .sort({ createdAt: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Course.distinct("category", { isPublished: true }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return res.status(200).json({
    success: true,
    courses: courses.map(toCourseSummary),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasPreviousPage: page > 1,
      hasNextPage: page < totalPages,
    },
    filters: {
      categories: categories.sort((a, b) => a.localeCompare(b)),
      levels: COURSE_LEVELS,
    },
  });
};

// GET /api/courses/:slug
export const getCourseBySlug = async (req, res) => {
  const slug = typeof req.params.slug === "string" ? req.params.slug.toLowerCase() : "";

  // A malformed slug can never match a course, so it is answered without touching the database.
  if (slug.length > MAX_SLUG_LENGTH || !SLUG_PATTERN.test(slug)) {
    throw new AppError("Course not found.", 404);
  }

  // Unpublished courses are treated exactly like courses that do not exist.
  const course = await Course.findOne({ slug, isPublished: true }).lean();
  if (!course) {
    throw new AppError("Course not found.", 404);
  }

  return res.status(200).json({ success: true, course: toCourseDetail(course) });
};