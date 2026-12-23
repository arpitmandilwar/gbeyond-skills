import Enrollment from "../models/Enrollment.js";
import AppError from "../utils/AppError.js";
import { findCourseWithLessonIds } from "../utils/lessonIds.js";
import { computeProgress, lessonIdsOf, toProgressResponse } from "../utils/progress.js";
import { OBJECT_ID } from "../validators/enrollmentQueryValidator.js";
import { notifyCourseCompleted } from "../services/notificationService.js";

const requireValidId = (id, message) => {
  if (typeof id !== "string" || !OBJECT_ID.test(id)) throw new AppError(message, 400);
};

// POST /api/enrollments/:enrollmentId/lessons/:lessonId/complete
// No request body is read. The server decides what the progress is.
export const completeLesson = async (req, res) => {
  const { enrollmentId } = req.params;
  requireValidId(enrollmentId, "Invalid enrollment ID.");
  requireValidId(req.params.lessonId, "Invalid lesson ID.");
  const lessonId = req.params.lessonId.toLowerCase();

  const enrollment = await Enrollment.findById(enrollmentId);
  if (!enrollment) throw new AppError("Enrollment not found.", 404);

  // Ownership: the enrollment must belong to the logged-in student.
  if (String(enrollment.student) !== String(req.user.id)) {
    throw new AppError("You do not have access to this enrollment.", 403);
  }
  if (enrollment.status === "cancelled") throw new AppError("This enrollment has been cancelled.", 409);

  const course = await findCourseWithLessonIds(enrollment.course);
  if (!course || !course.isPublished) throw new AppError("This course is currently unavailable.", 404);

  // The lesson must really belong to this course's syllabus.
  const lessonIds = lessonIdsOf(course);
  if (!lessonIds.includes(lessonId)) throw new AppError("Lesson not found in this course.", 404);

  const alreadyCompleted = enrollment.completedLessons.some((id) => String(id) === lessonId);
  const now = new Date();

  // $addToSet adds the ID only if it is not there yet, so a double click or two simultaneous
  // requests can never create a duplicate entry.
  const updated = await Enrollment.findOneAndUpdate(
    { _id: enrollment._id, student: req.user.id },
    { $addToSet: { completedLessons: lessonId }, $set: { lastAccessedAt: now } },
    { returnDocument: "after" }
  );
  if (!updated) throw new AppError("Enrollment not found.", 404);

  // Recalculate from the trusted data and store the result.
  const progress = computeProgress(updated.completedLessons, lessonIds);
  updated.progressPercentage = progress.percent;
  updated.status = progress.isComplete ? "completed" : "active";
  updated.completedAt = progress.isComplete ? (updated.completedAt ?? now) : null;
  await updated.save();

  
  // Tell the student once, when the course becomes complete (also de-duplicated by enrollment).
  if (progress.isComplete && enrollment.status !== "completed") {
    await notifyCourseCompleted({
      studentId: req.user.id,
      enrollmentId: updated._id,
      courseId: course._id,
      courseTitle: course.title,
    });
  }

  return res.status(200).json({
    success: true,
    message: alreadyCompleted ? "This lesson was already marked as completed." : "Lesson marked as completed.",
    alreadyCompleted,
    progress: toProgressResponse(updated, lessonIds),
  });
};

// GET /api/enrollments/:enrollmentId/progress
export const getProgress = async (req, res) => {
  const { enrollmentId } = req.params;
  requireValidId(enrollmentId, "Invalid enrollment ID.");

  const enrollment = await Enrollment.findById(enrollmentId).lean();
  if (!enrollment) throw new AppError("Enrollment not found.", 404);

  // Only the owning student or an admin may read it.
  if (req.user.role !== "admin" && String(enrollment.student) !== String(req.user.id)) {
    throw new AppError("You do not have access to this enrollment.", 403);
  }

  const course = await findCourseWithLessonIds(enrollment.course);
  const lessonIds = course ? lessonIdsOf(course) : [];

  return res.status(200).json({
    success: true,
    courseId: String(enrollment.course),
    progress: toProgressResponse(enrollment, lessonIds),
  });
};