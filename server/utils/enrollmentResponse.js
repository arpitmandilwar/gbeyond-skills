import { computeProgress, lessonIdsOf, statusFor } from "./progress.js";

// Fields of a course that a student may see inside an enrollment. Lesson IDs are loaded only
// to count lessons for the progress. They are not sent back.
export const ENROLLMENT_COURSE_FIELDS =
  "slug title shortDescription category level instructor thumbnail duration language isPublished isDemo syllabus.lessons._id";

const toEnrollmentCourse = (course) =>
  course && typeof course === "object" && course.title
    ? {
        id: String(course._id),
        slug: course.slug,
        title: course.title,
        shortDescription: course.shortDescription,
        category: course.category,
        level: course.level,
        instructor: course.instructor,
        thumbnail: course.thumbnail ?? "",
        duration: course.duration,
        language: course.language,
        isPublished: Boolean(course.isPublished),
        isDemo: Boolean(course.isDemo),
      }
    : null; // the course no longer exists

// Progress is recalculated from the course's current lessons every time, so it stays correct
// even if an admin adds or removes lessons later.
export const toEnrollment = (enrollment) => {
  const progress = computeProgress(enrollment.completedLessons, lessonIdsOf(enrollment.course));
  return {
    id: String(enrollment._id),
    status: statusFor(enrollment.status, progress),
    progressPercentage: progress.percent,
    completedLessons: progress.completedLessons,
    totalLessons: progress.totalLessons,
    enrolledAt: enrollment.enrolledAt,
    lastAccessedAt: enrollment.lastAccessedAt ?? null,
    completedAt: progress.isComplete ? (enrollment.completedAt ?? null) : null,
    courseId: String(enrollment.course?._id ?? enrollment.course),
    course: toEnrollmentCourse(enrollment.course),
  };
};

// Admins additionally see which student owns the enrollment, with name and email only.
export const toEnrollmentForAdmin = (enrollment) => ({
  ...toEnrollment(enrollment),
  student:
    enrollment.student && typeof enrollment.student === "object" && enrollment.student.email
      ? {
          id: String(enrollment.student._id),
          fullName: enrollment.student.fullName,
          email: enrollment.student.email,
        }
      : { id: String(enrollment.student) },
});