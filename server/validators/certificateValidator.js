import { REVOKE_REASON_MAX, REVOKE_REASON_MIN } from "../utils/certificateRules.js";

export const OBJECT_ID = /^[a-f0-9]{24}$/i;

// Only the course is read from the body. A student ID or a progress value is never accepted.
export function parseGenerateBody(body) {
  const courseId = body && typeof body === "object" ? body.courseId : undefined;
  if (typeof courseId !== "string" || !OBJECT_ID.test(courseId.trim())) {
    return { errors: { courseId: "A valid course ID is required." } };
  }
  return { courseId: courseId.trim().toLowerCase(), errors: {} };
}

export function parseRevokeBody(body) {
  const raw = body && typeof body === "object" ? body.reason : undefined;
  if (typeof raw !== "string") return { errors: { reason: "A reason is required." } };
  const reason = raw.trim().replace(/\s+/g, " ");
  if (reason.length < REVOKE_REASON_MIN) {
    return { errors: { reason: `Please give a reason of at least ${REVOKE_REASON_MIN} characters.` } };
  }
  if (reason.length > REVOKE_REASON_MAX) {
    return { errors: { reason: `The reason must be at most ${REVOKE_REASON_MAX} characters.` } };
  }
  return { reason, errors: {} };
}

const first = (value) => (Array.isArray(value) ? value[0] : value);

export function parseAdminCertificateQuery(query) {
  const errors = {};
  const values = { page: 1, limit: 10, status: undefined, search: undefined };

  const page = first(query.page);
  if (page !== undefined) {
    if (!/^\d{1,6}$/.test(String(page)) || Number(page) < 1) errors.page = "Page must be a positive whole number.";
    else values.page = Number(page);
  }

  const limit = first(query.limit);
  if (limit !== undefined) {
    if (!/^\d{1,3}$/.test(String(limit)) || Number(limit) < 1 || Number(limit) > 50) {
      errors.limit = "Limit must be between 1 and 50.";
    } else values.limit = Number(limit);
  }

  const status = first(query.status);
  if (status !== undefined && status !== "") {
    if (status !== "issued" && status !== "revoked") errors.status = "Status must be issued or revoked.";
    else values.status = status;
  }

  const search = first(query.search);
  if (search !== undefined) {
    if (typeof search !== "string" || search.length > 100) errors.search = "Search text is too long.";
    else if (search.trim()) values.search = search.trim().replace(/\s+/g, " ");
  }

  return { values, errors };
}