import api from "./api.js";

export async function fetchCourses(params, signal) {
  const { data } = await api.get("/courses", { params, signal });
  return data;
}

export async function fetchCourse(slug, signal) {
  const { data } = await api.get(`/courses/${encodeURIComponent(slug)}`, { signal });
  return data;
}