import api from "./api.js";

// Only coverLetter and resumeUrl are sent. The student comes from the login cookie, the job from the address.
export async function applyToJob(jobId, body) {
  const { data } = await api.post(`/jobs/${encodeURIComponent(jobId)}/apply`, body);
  return data;
}

export async function listMyApplications(params, signal) {
  const { data } = await api.get("/applications/my", { params, signal });
  return data;
}

export async function getApplication(id, signal) {
  const { data } = await api.get(`/applications/${encodeURIComponent(id)}`, { signal });
  return data;
}

export async function withdrawApplication(id) {
  const { data } = await api.patch(`/applications/${encodeURIComponent(id)}/withdraw`);
  return data;
}