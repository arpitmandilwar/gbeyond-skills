import api from "./api.js";

export async function listAdminJobs(params, signal) {
  const { data } = await api.get("/admin/jobs", { params, signal });
  return data;
}

export async function getAdminJob(id, signal) {
  const { data } = await api.get(`/admin/jobs/${encodeURIComponent(id)}`, { signal });
  return data;
}

export async function createJob(payload) {
  const { data } = await api.post("/admin/jobs", payload);
  return data;
}

export async function updateJob(id, payload) {
  const { data } = await api.put(`/admin/jobs/${encodeURIComponent(id)}`, payload);
  return data;
}

// body: { status?, isPublished?, moderationNote? }
export async function updateJobStatus(id, body) {
  const { data } = await api.patch(`/admin/jobs/${encodeURIComponent(id)}/status`, body);
  return data;
}

export async function deleteJob(id) {
  const { data } = await api.delete(`/admin/jobs/${encodeURIComponent(id)}`);
  return data;
}