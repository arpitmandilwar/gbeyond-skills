import api from "./api.js";

// The student is never sent. The server takes it from the login cookie.
export async function enrollInCourse(courseId) {
  const { data } = await api.post(`/enrollments/${encodeURIComponent(courseId)}`);
  return data;
}

export async function listMyEnrollments(params, signal) {
  const { data } = await api.get("/enrollments/my", { params, signal });
  return data;
}

export async function getEnrollment(id, signal) {
  const { data } = await api.get(`/enrollments/${encodeURIComponent(id)}`, { signal });
  return data;
}