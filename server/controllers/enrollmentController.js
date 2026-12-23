import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import AppError from "../utils/AppError.js";
import {
  ENROLLMENT_COURSE_FIELDS,
  toEnrollment,
  toEnrollmentForAdmin,
} from "../utils/enrollmentResponse.js";
import { OBJECT_ID, parseEnrollmentQuery } from "../validators/enrollmentQueryValidator.js";

const requireValidId = (id, message) => {
  if (typeof id !== "string" || !OBJECT_ID.test(id)) throw new AppError(message, 400);
};

const alreadyEnrolled = () => new AppError("You are already enrolled in this course.", 409);

// POST /api/enrollments/:courseId
// The student is always the logged-in user (req.user, set from the verified token).
// Nothing in the request body is read, so a student ID can never be supplied by the client.
export const enrollInCourse = async (req, res) => {
  requireValidId(req.params.courseId, "Invalid course ID.");

  // Unpublished courses are answered exactly like courses that do not exist.
  const course = await Course.findOne({ _id: req.params.courseId, isPublished: true }).select(
    ENROLLMENT_COURSE_FIELDS
  );
  if (!course) throw new AppError("Course not found.", 404);

  const studentId = req.user.id;

  if (await Enrollment.exists({ student: studentId, course: course._id })) throw alreadyEnrolled();

  let enrollment;
  try {
    enrollment = await Enrollment.create({ student: studentId, course: course._id });
  } catch (error) {
    // Two requests at the same moment: the unique index lets only one succeed.
    if (error.code === 11000) throw alreadyEnrolled();
    throw error;
  }

  enrollment.course = course; // already loaded, so no second query
  return res.status(201).json({
    success: true,
    message: "You are now enrolled in this course.",
    enrollment: toEnrollment(enrollment),
  });
};

// GET /api/enrollments/my
export const listMyEnrollments = async (req, res) => {
  const { values, errors } = parseEnrollmentQuery(req.query);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Invalid query parameters.", errors });
  }

  const { page, limit, course, status } = values;

  // The student filter always comes from the logged-in user, never from the query string.
  const filter = { student: req.user.id };
  if (course) filter.course = course;
  if (status) filter.status = status;

  const [total, enrollments] = await Promise.all([
    Enrollment.countDocuments(filter),
    Enrollment.find(filter)
      .sort({ enrolledAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({ path: "course", select: ENROLLMENT_COURSE_FIELDS })
      .lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return res.status(200).json({
    success: true,
    enrollments: enrollments.map(toEnrollment),
    pagination: { page, limit, total, totalPages, hasPreviousPage: page > 1, hasNextPage: page < totalPages },
  });
};

// GET /api/enrollments/:id
export const getEnrollment = async (req, res) => {
  requireValidId(req.params.id, "Invalid enrollment ID.");

  const enrollment = await Enrollment.findById(req.params.id)
    .populate({ path: "course", select: ENROLLMENT_COURSE_FIELDS })
    .populate({ path: "student", select: "fullName email" })
    .lean();
  if (!enrollment) throw new AppError("Enrollment not found.", 404);

  const isAdmin = req.user.role === "admin";
  const ownerId = String(enrollment.student?._id ?? enrollment.student);

  // Ownership is checked on the server. Only the owner or an admin may read it.
  if (!isAdmin && ownerId !== String(req.user.id)) {
    throw new AppError("You do not have access to this enrollment.", 403);
  }

  return res.status(200).json({
    success: true,
    enrollment: isAdmin ? toEnrollmentForAdmin(enrollment) : toEnrollment(enrollment),
  });
};