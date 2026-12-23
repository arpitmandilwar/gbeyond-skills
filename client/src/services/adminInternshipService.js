import api from "./api.js";

export async function listAdminInternships(params, signal) {
  const { data } = await api.get("/admin/internships", { params, signal });
  return data;
}

export async function getAdminInternship(id, signal) {
  const { data } = await api.get(`/admin/internships/${encodeURIComponent(id)}`, { signal });
  return data;
}

export async function createInternship(payload) {
  const { data } = await api.post("/admin/internships", payload);
  return data;
}

export async function updateInternship(id, payload) {
  const { data } = await api.put(`/admin/internships/${encodeURIComponent(id)}`, payload);
  return data;
}

// body: { status?, isPublished?, moderationNote? }
export async function updateInternshipStatus(id, body) {
  const { data } = await api.patch(`/admin/internships/${encodeURIComponent(id)}/status`, body);
  return data;
}

export async function deleteInternship(id) {
  const { data } = await api.delete(`/admin/internships/${encodeURIComponent(id)}`);
  return data;
}