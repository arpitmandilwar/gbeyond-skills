import { ISSUER_NAME } from "./certificateRules.js";
import config from "../config/env.js";

// The page of the client app where anyone can check a certificate.
export const verificationUrlFor = (certificateId) =>
  `${config.clientOrigins[0] ?? "http://localhost:5173"}/verify-certificate/${certificateId}`;

// For the student who owns the certificate.
export const toCertificate = (certificate) => ({
  id: String(certificate._id),
  certificateId: certificate.certificateId,
  courseId: String(certificate.course),
  courseTitle: certificate.courseTitle,
  studentName: certificate.studentName,
  issuedAt: certificate.issuedAt,
  completionPercentage: certificate.completionPercentage,
  status: certificate.status,
  verificationUrl: verificationUrlFor(certificate.certificateId),
});

// For anyone with the ID. This is the minimum needed to verify a certificate:
// no database IDs, no email, no student ID, no revocation reason.
export const toPublicVerification = (certificate) => ({
  valid: certificate.status === "issued",
  status: certificate.status,
  certificateId: certificate.certificateId,
  studentName: certificate.studentName,
  courseTitle: certificate.courseTitle,
  issuedAt: certificate.issuedAt,
  issuer: ISSUER_NAME,
});

// For admins: adds the revocation record. Still no email or other account details.
export const toAdminCertificate = (certificate) => ({
  ...toCertificate(certificate),
  studentId: String(certificate.student),
  revokedAt: certificate.revokedAt ?? null,
  revokedReason: certificate.status === "revoked" ? (certificate.revokedReason ?? "") : "",
});