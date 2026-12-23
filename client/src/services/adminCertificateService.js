import api from "./api.js";

export async function listAdminCertificates(params, signal) {
  const { data } = await api.get("/admin/certificates", { params, signal });
  return data;
}

export async function revokeCertificate(certificateId, reason) {
  const { data } = await api.post(`/admin/certificates/${encodeURIComponent(certificateId)}/revoke`, { reason });
  return data;
}