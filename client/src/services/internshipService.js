import api from "./api.js";

// Public internship listing. Only approved, published and open internships are ever returned.
export async function listInternships(params, signal) {
  const { data } = await api.get("/internships", { params, signal });
  return data;
}

export async function getInternship(slug, signal) {
  const { data } = await api.get(`/internships/${encodeURIComponent(slug)}`, { signal });
  return data;
}