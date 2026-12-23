import api from "./api.js";

// Only the course is sent. The student comes from the login cookie and progress is
// calculated by the server.
export async function generateCertificate(courseId) {
  const { data } = await api.post("/certificates/generate", { courseId });
  return data;
}

export async function listMyCertificates(signal) {
  const { data } = await api.get("/certificates/my", { signal });
  return data;
}

// Public: no login is needed.
export async function verifyCertificate(certificateId, signal) {
  const { data } = await api.get(`/certificates/${encodeURIComponent(certificateId)}`, { signal });
  return data;
}

// The PDF arrives as a file (blob). If the server answers with an error, the error body is a blob
// too, so it is read here to let describeApiError show the real message.
export async function downloadCertificatePdf(certificateId) {
  try {
    const response = await api.get(`/certificates/${encodeURIComponent(certificateId)}/pdf`, {
      responseType: "blob",
    });
    return response.data;
  } catch (error) {
    if (error.response?.data instanceof Blob) {
      try {
        error.response.data = JSON.parse(await error.response.data.text());
      } catch {
        error.response.data = {};
      }
    }
    throw error;
  }
}