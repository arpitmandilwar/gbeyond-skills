import api from "./api.js";

export async function listAdminCourses(params, signal) {
  const { data } = await api.get("/admin/courses", { params, signal });
  return data;
}

export async function getAdminCourse(id, signal) {
  const { data } = await api.get(`/admin/courses/${encodeURIComponent(id)}`, { signal });
  return data;
}

export async function createCourse(payload) {
  const { data } = await api.post("/admin/courses", payload);
  return data;
}

export async function updateCourse(id, payload) {
  const { data } = await api.put(`/admin/courses/${encodeURIComponent(id)}`, payload);
  return data;
}

export async function setCoursePublished(id, isPublished) {
  const { data } = await api.patch(`/admin/courses/${encodeURIComponent(id)}/publish`, { isPublished });
  return data;
}

export async function deleteCourse(id) {
  const { data } = await api.delete(`/admin/courses/${encodeURIComponent(id)}`);
  return data;
}