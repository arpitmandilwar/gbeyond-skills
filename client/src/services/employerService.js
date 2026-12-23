import api from "./api.js";

export async function getEmployerDashboard(signal) {
  const { data } = await api.get("/employer/dashboard", { signal });
  return data;
}

export async function getCompany(signal) {
  const { data } = await api.get("/employer/company", { signal });
  return data;
}

// Only the editable company fields are sent. The owner comes from the login, never from this request.
export async function updateCompany(body) {
  const { data } = await api.patch("/employer/company", body);
  return data;
}