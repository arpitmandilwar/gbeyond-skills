// Progress is always calculated here, from the course's real lessons.
// Nothing sent by the browser (such as a percentage) is ever used.

// Every lesson ID of a course, as strings. Works for populated documents and lean objects.
export function lessonIdsOf(course) {
  return (course?.syllabus ?? []).flatMap((section) =>
    (section.lessons ?? []).map((lesson) => lesson._id).filter(Boolean).map(String)
  );
}

// completedRaw may contain duplicates or IDs of lessons that were deleted later.
// Only unique IDs that still exist in the course are counted.
export function computeProgress(completedRaw, lessonIds) {
  const existing = new Set(lessonIds);
  const done = new Set();
  for (const id of completedRaw ?? []) {
    const value = String(id);
    if (existing.has(value)) done.add(value);
  }

  const total = lessonIds.length;
  const completed = done.size;

  let percent = 0; // a course with no lessons stays at 0 and never divides by zero
  if (total > 0) {
    if (completed === total) percent = 100;
    else percent = Math.min(99, Math.max(completed > 0 ? 1 : 0, Math.round((completed / total) * 100)));
  }

  return {
    completedLessonIds: [...done],
    completedLessons: completed,
    totalLessons: total,
    percent,
    isComplete: total > 0 && completed === total,
  };
}

// A cancelled enrollment stays cancelled. Otherwise the status follows the real progress.
export const statusFor = (storedStatus, progress) =>
  storedStatus === "cancelled" ? "cancelled" : progress.isComplete ? "completed" : "active";

export function toProgressResponse(enrollment, lessonIds) {
  const progress = computeProgress(enrollment.completedLessons, lessonIds);
  return {
    enrollmentId: String(enrollment._id),
    status: statusFor(enrollment.status, progress),
    progressPercentage: progress.percent,
    completedLessons: progress.completedLessons,
    totalLessons: progress.totalLessons,
    completedLessonIds: progress.completedLessonIds,
    isCompleted: progress.isComplete,
    lastAccessedAt: enrollment.lastAccessedAt ?? null,
    completedAt: progress.isComplete ? (enrollment.completedAt ?? null) : null,
  };
}