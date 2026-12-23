import api from "./api.js";

// Only coverLetter and resumeUrl are sent. The student comes from the login cookie, the internship from the address.
export async function applyToInternship(internshipId, body) {
  const { data } = await api.post(`/internships/${encodeURIComponent(internshipId)}/apply`, body);
  return data;
}

export async function listMyInternshipApplications(params, signal) {
  const { data } = await api.get("/internship-applications/my", { params, signal });
  return data;
}

export async function getInternshipApplication(id, signal) {
  const { data } = await api.get(`/internship-applications/${encodeURIComponent(id)}`, { signal });
  return data;
}

export async function withdrawInternshipApplication(id) {
  const { data } = await api.patch(`/internship-applications/${encodeURIComponent(id)}/withdraw`);
  return data;
}