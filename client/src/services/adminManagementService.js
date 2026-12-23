import api from "./api.js";

// Empty filters are not sent.
const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== "" && value !== undefined));

export async function getManagementStats(signal) {
  const { data } = await api.get("/admin/management-stats", { signal });
  return data;
}

export async function listUsers(params, signal) {
  const { data } = await api.get("/admin/users", { params: clean(params), signal });
  return data;
}

export async function getUser(id, signal) {
  const { data } = await api.get(`/admin/users/${encodeURIComponent(id)}`, { signal });
  return data;
}

// status is "active" or "inactive". Nothing is ever deleted.
export async function updateUserStatus(id, status) {
  const { data } = await api.patch(`/admin/users/${encodeURIComponent(id)}/status`, { status });
  return data;
}

export async function listCompanies(params, signal) {
  const { data } = await api.get("/admin/companies", { params: clean(params), signal });
  return data;
}

export async function getCompany(id, signal) {
  const { data } = await api.get(`/admin/companies/${encodeURIComponent(id)}`, { signal });
  return data;
}

// status is "pending", "approved" or "rejected". A rejection needs a reason.
export async function updateCompanyVerification(id, status, reason = "") {
  const { data } = await api.patch(`/admin/companies/${encodeURIComponent(id)}/verification`, { status, reason });
  return data;
}