import Enrollment from "../models/Enrollment.js";
import AppError from "../utils/AppError.js";
import { toLearningCourse } from "../utils/courseResponse.js";
import { findCourseWithLessonIds } from "../utils/lessonIds.js";
import { lessonIdsOf, toProgressResponse } from "../utils/progress.js";
import { OBJECT_ID } from "../validators/enrollmentQueryValidator.js";

// GET /api/learning/:courseId
// The lesson content (including video links) is only sent to an enrolled student or an admin.
export const getLearningCourse = async (req, res) => {
  const { courseId } = req.params;
  if (typeof courseId !== "string" || !OBJECT_ID.test(courseId)) throw new AppError("Invalid course ID.", 400);

  const course = await findCourseWithLessonIds(courseId);
  if (!course) throw new AppError("Course not found.", 404);

  const isAdmin = req.user.role === "admin";
  let enrollment = null;

  if (!isAdmin) {
    // Students never see unpublished content, and cannot tell it exists.
    if (!course.isPublished) throw new AppError("Course not found.", 404);

    enrollment = await Enrollment.findOne({ student: req.user.id, course: course._id });
    if (!enrollment || enrollment.status === "cancelled") {
      return res.status(403).json({
        success: false,
        message: "Enroll in this course to access its lessons.",
        courseSlug: course.slug, // the course is published, so its address is already public
      });
    }

    enrollment.lastAccessedAt = new Date();
    await Enrollment.updateOne({ _id: enrollment._id }, { $set: { lastAccessedAt: enrollment.lastAccessedAt } });
  }

  return res.status(200).json({
    success: true,
    preview: isAdmin,
    course: toLearningCourse(course),
    enrollmentId: enrollment ? String(enrollment._id) : null,
    progress: enrollment ? toProgressResponse(enrollment, lessonIdsOf(course)) : null,
  });
};