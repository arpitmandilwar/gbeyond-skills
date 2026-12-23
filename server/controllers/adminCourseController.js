import Course from "../models/Course.js";
import AppError from "../utils/AppError.js";
import { escapeRegex } from "../utils/courseRules.js";
import { countRelatedRecords } from "../utils/courseRelations.js";
import {
  ADMIN_LIST_FIELDS,
  toAdminCourseDetail,
  toAdminCourseSummary,
} from "../utils/courseResponse.js";
import { parseAdminCourseQuery } from "../validators/adminCourseQueryValidator.js";
import { validateCourseInput } from "../validators/courseValidator.js";

const OBJECT_ID = /^[a-f0-9]{24}$/i;

const requireValidId = (id) => {
  if (typeof id !== "string" || !OBJECT_ID.test(id)) {
    throw new AppError("Invalid course ID.", 400);
  }
};

const courseNotFound = () => new AppError("Course not found.", 404);

// Lessons keep a permanent ID, because students' progress refers to it.
// An ID sent by the form is kept only if it belongs to a lesson that already exists in this
// course (and only once). Any other ID is ignored and the lesson gets a new one, so the
// request can never choose an arbitrary ID.
const withStableLessonIds = (syllabus, existingIds) => {
  const used = new Set();
  return syllabus.map((section) => ({
    title: section.title,
    lessons: section.lessons.map(({ id, ...lesson }) => {
      if (id && existingIds.has(id) && !used.has(id)) {
        used.add(id);
        return { ...lesson, _id: id };
      }
      return lesson;
    }),
  }));
};

const slugTaken = (res) =>
  res.status(409).json({
    success: false,
    message: "A course with this slug already exists.",
    errors: { slug: "A course with this slug already exists." },
  });

const invalidInput = (res, errors) =>
  res.status(400).json({
    success: false,
    message: errors.form || "Please correct the errors and try again.",
    errors,
  });

// GET /api/admin/courses
export const listAdminCourses = async (req, res) => {
  const { values, errors } = parseAdminCourseQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }

  const { search, category, level, status, page, limit } = values;

  // Unlike the public listing, drafts are included unless a status filter says otherwise.
  const filter = {};
  if (status === "published") filter.isPublished = true;
  if (status === "draft") filter.isPublished = false;
  if (category) filter.category = category;
  if (level) filter.level = level;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: pattern }, { slug: pattern }, { instructor: pattern }];
  }

  const [total, courses, categories] = await Promise.all([
    Course.countDocuments(filter),
    Course.find(filter)
      .select(ADMIN_LIST_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Course.distinct("category"),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return res.status(200).json({
    success: true,
    courses: courses.map(toAdminCourseSummary),
    pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
    filters: { categories: categories.sort((a, b) => a.localeCompare(b)) },
  });
};

// GET /api/admin/courses/:id
export const getAdminCourse = async (req, res) => {
  requireValidId(req.params.id);

  const course = await Course.findById(req.params.id).lean();
  if (!course) throw courseNotFound();

  return res.status(200).json({ success: true, course: toAdminCourseDetail(course) });
};

// POST /api/admin/courses
export const createCourse = async (req, res) => {
  const { values, errors } = validateCourseInput(req.body);
  if (Object.keys(errors).length > 0) return invalidInput(res, errors);

  if (await Course.exists({ slug: values.slug })) return slugTaken(res);

  let course;
  try {
    // Only the validated, whitelisted values are used. New courses are drafts unless asked otherwise.
    course = await Course.create({ ...values, syllabus: withStableLessonIds(values.syllabus, new Set()) });
  } catch (error) {
    if (error.code === 11000) return slugTaken(res); // two requests with the same slug at once
    throw error;
  }

  return res.status(201).json({
    success: true,
    message: "Course created successfully.",
    course: toAdminCourseDetail(course.toObject()),
  });
};

// PUT /api/admin/courses/:id
export const updateCourse = async (req, res) => {
  requireValidId(req.params.id);

  const { values, errors } = validateCourseInput(req.body);
  if (Object.keys(errors).length > 0) return invalidInput(res, errors);

  const course = await Course.findById(req.params.id);
  if (!course) throw courseNotFound();

  if (await Course.exists({ slug: values.slug, _id: { $ne: course._id } })) return slugTaken(res);

  // Fields are assigned one by one. isPublished and isDemo only change when they were sent.
  course.title = values.title;
  course.slug = values.slug;
  course.shortDescription = values.shortDescription;
  course.description = values.description;
  course.category = values.category;
  course.level = values.level;
  course.instructor = values.instructor;
  course.thumbnail = values.thumbnail;
  course.price = values.price;
  course.originalPrice = values.originalPrice;
  course.duration = values.duration;
  course.language = values.language;
  course.skills = values.skills;
  course.prerequisites = values.prerequisites;
  course.learningOutcomes = values.learningOutcomes;
  const existingLessonIds = new Set(
    course.syllabus.flatMap((section) => section.lessons.map((lesson) => String(lesson._id)))
  );
  course.syllabus = withStableLessonIds(values.syllabus, existingLessonIds);
  if (values.isPublished !== undefined) course.isPublished = values.isPublished;
  if (values.isDemo !== undefined) course.isDemo = values.isDemo;

  try {
    await course.save();
  } catch (error) {
    if (error.code === 11000) return slugTaken(res);
    throw error;
  }

  return res.status(200).json({
    success: true,
    message: "Course updated successfully.",
    course: toAdminCourseDetail(course.toObject()),
  });
};

// PATCH /api/admin/courses/:id/publish
export const setCoursePublished = async (req, res) => {
  requireValidId(req.params.id);

  // Strictly one field, strictly a boolean.
  const body = req.body;
  const keys = body && typeof body === "object" && !Array.isArray(body) ? Object.keys(body) : [];
  if (keys.length !== 1 || keys[0] !== "isPublished" || typeof body.isPublished !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "Send { \"isPublished\": true } or { \"isPublished\": false }.",
      errors: { isPublished: "This must be true or false." },
    });
  }

  const course = await Course.findById(req.params.id);
  if (!course) throw courseNotFound();

  course.isPublished = body.isPublished;
  await course.save();

  return res.status(200).json({
    success: true,
    message: body.isPublished ? "Course published." : "Course unpublished.",
    course: toAdminCourseDetail(course.toObject()),
  });
};

// DELETE /api/admin/courses/:id
export const deleteCourse = async (req, res) => {
  requireValidId(req.params.id);

  const course = await Course.findById(req.params.id).select("title slug isPublished");
  if (!course) throw courseNotFound();

  // Safeguard 1: a course that students can see must be taken down first.
  if (course.isPublished) {
    throw new AppError("Unpublish this course before deleting it.", 409);
  }

  // Safeguard 2: never silently remove students' learning records.
  const related = await countRelatedRecords(course._id);
  if (related > 0) {
    throw new AppError(
      `This course has ${related} related learning record(s), so it cannot be deleted. Keep it unpublished instead.`,
      409
    );
  }

  await course.deleteOne();

  return res.status(200).json({
    success: true,
    message: "Course deleted.",
    course: { id: String(course._id), title: course.title, slug: course.slug },
  });
};