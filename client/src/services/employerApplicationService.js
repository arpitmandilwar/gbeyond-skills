import api from "./api.js";

// Empty filters are not sent.
const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== "" && value !== undefined));

// type is "job" or "internship". The employer is never sent: the server reads it from the login.
export async function listEmployerApplications(params, signal) {
  const { data } = await api.get("/employer/applications", { params: clean(params), signal });
  return data;
}

export async function listApplicationOpportunities(type, signal) {
  const { data } = await api.get("/employer/applications/opportunities", { params: { type }, signal });
  return data;
}

export async function getEmployerApplication(type, id, signal) {
  const { data } = await api.get(`/employer/applications/${encodeURIComponent(id)}`, { params: { type }, signal });
  return data;
}

export async function updateApplicationStatus(type, id, status) {
  const { data } = await api.patch(`/employer/applications/${encodeURIComponent(id)}/status`, { status }, { params: { type } });
  return data;
}