import api from "./api.js";

const PATHS = { job: "/employer/jobs", internship: "/employer/internships" };

// Empty filters are not sent.
const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== "" && value !== undefined));

export async function listListings(kind, params, signal) {
  const { data } = await api.get(PATHS[kind], { params: clean(params), signal });
  return data;
}

export async function getListing(kind, id, signal) {
  const { data } = await api.get(`${PATHS[kind]}/${encodeURIComponent(id)}`, { signal });
  return data;
}

// No id creates a listing, an id updates it. The payload carries an `action`: "draft" or "submit".
// The company, the status and the owner are never sent. The server decides all three.
export async function saveListing(kind, id, payload) {
  const { data } = id ? await api.put(`${PATHS[kind]}/${encodeURIComponent(id)}`, payload) : await api.post(PATHS[kind], payload);
  return data;
}

export async function closeListing(kind, id) {
  const { data } = await api.patch(`${PATHS[kind]}/${encodeURIComponent(id)}/close`);
  return data;
}