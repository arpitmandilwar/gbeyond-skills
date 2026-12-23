import api from "./api.js";

// Empty filters are not sent.
const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== "" && value !== undefined));

export async function getModerationStats(signal) {
  const { data } = await api.get("/admin/moderation-stats", { signal });
  return data;
}

// kind is "job" or "internship". The list and the details are the existing admin endpoints (now with the employer added).
const base = (kind) => (kind === "internship" ? "/admin/internships" : "/admin/jobs");

export async function listAdminListings(kind, params, signal) {
  const { data } = await api.get(base(kind), { params: clean(params), signal });
  return data;
}

export async function getAdminListing(kind, id, signal) {
  const { data } = await api.get(`${base(kind)}/${encodeURIComponent(id)}`, { signal });
  return data;
}

// action is "approve", "reject" or "close". A rejection needs a reason. Nothing is ever deleted.
export async function moderateListing(kind, id, action, reason = "") {
  const { data } = await api.patch(`${base(kind)}/${encodeURIComponent(id)}/moderation`, { action, reason });
  return data;
}

export async function listAdminApplications(params, signal) {
  const { data } = await api.get("/admin/applications", { params: clean(params), signal });
  return data;
}

export async function getAdminApplication(type, id, signal) {
  const { data } = await api.get(`/admin/applications/${encodeURIComponent(id)}`, { params: { type }, signal });
  return data;
}