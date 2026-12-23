import api from "./api.js";

export async function registerStudent(payload) {
  const { data } = await api.post("/auth/register", payload);
  return data;
}

export async function loginStudent(credentials) {
  const { data } = await api.post("/auth/login", credentials);
  return data;
}

export async function logoutStudent() {
  const { data } = await api.post("/auth/logout");
  return data;
}

export async function getCurrentUser() {
  const { data } = await api.get("/auth/me");
  return data;
}

export async function registerEmployer(payload) {
  const { data } = await api.post("/auth/register-employer", payload);
  return data;
}