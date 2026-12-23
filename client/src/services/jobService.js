import api from "./api.js";

// Public job listing. Only approved, published and open jobs are ever returned.
export async function listJobs(params, signal) {
  const { data } = await api.get("/jobs", { params, signal });
  return data;
}

export async function getJob(slug, signal) {
  const { data } = await api.get(`/jobs/${encodeURIComponent(slug)}`, { signal });
  return data;
}