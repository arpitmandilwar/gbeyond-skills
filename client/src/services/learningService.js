import api from "./api.js";

// Lessons and video links, for an enrolled student (or an admin preview).
export async function getLearningCourse(courseId, signal) {
  const { data } = await api.get(`/learning/${encodeURIComponent(courseId)}`, { signal });
  return data;
}

// No progress value is sent. The server works it out.
export async function completeLesson(enrollmentId, lessonId) {
  const { data } = await api.post(
    `/enrollments/${encodeURIComponent(enrollmentId)}/lessons/${encodeURIComponent(lessonId)}/complete`
  );
  return data;
}

export async function getProgress(enrollmentId, signal) {
  const { data } = await api.get(`/enrollments/${encodeURIComponent(enrollmentId)}/progress`, { signal });
  return data;
}