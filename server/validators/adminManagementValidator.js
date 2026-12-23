import { OBJECT_ID } from "../utils/applicationRules.js";
import {
  DEFAULT_LIMIT,
  MANAGEABLE_ROLES,
  MAX_LIMIT,
  SEARCH_MAX,
  USER_STATUSES,
  VERIFICATION_REASON_MAX,
  VERIFICATION_REASON_MIN,
} from "../utils/adminManagementRules.js";
import { VERIFICATION_STATUSES } from "../utils/companyRules.js";

function readInteger(raw, name, { min, max, fallback }, errors) {
  if (raw === undefined || raw === "") return fallback;
  if (typeof raw !== "string" || !/^\d{1,6}$/.test(raw.trim())) {
    errors[name] = `${name} must be a whole number.`;
    return fallback;
  }
  const value = Number(raw);
  if (value < min || value > max) {
    errors[name] = `${name} must be between ${min} and ${max}.`;
    return fallback;
  }
  return value;
}

function readChoice(raw, name, allowed, errors) {
  if (raw === undefined || raw === "") return "";
  if (typeof raw !== "string" || !allowed.includes(raw.trim())) {
    errors[name] = `${name} must be one of: ${allowed.join(", ")}.`;
    return "";
  }
  return raw.trim();
}

function readSearch(raw, errors) {
  if (raw === undefined || raw === "") return "";
  if (typeof raw !== "string") {
    errors.search = "Search must be text.";
    return "";
  }
  if (raw.trim().length > SEARCH_MAX) {
    errors.search = `Search must be at most ${SEARCH_MAX} characters.`;
    return "";
  }
  return raw.trim();
}

const paging = (query, errors) => ({
  page: readInteger(query?.page, "page", { min: 1, max: 100000, fallback: 1 }, errors),
  limit: readInteger(query?.limit, "limit", { min: 1, max: MAX_LIMIT, fallback: DEFAULT_LIMIT }, errors),
});

// GET /api/admin/users?role=&status=&search=&page=&limit=
export function parseUserQuery(query) {
  const errors = {};
  const values = {
    ...paging(query, errors),
    role: readChoice(query?.role, "role", MANAGEABLE_ROLES, errors),
    status: readChoice(query?.status, "status", USER_STATUSES, errors),
    search: readSearch(query?.search, errors),
  };
  return { values, errors };
}

// GET /api/admin/companies?status=&search=&page=&limit=
export function parseCompanyQuery(query) {
  const errors = {};
  const values = {
    ...paging(query, errors),
    status: readChoice(query?.status, "status", VERIFICATION_STATUSES, errors),
    search: readSearch(query?.search, errors),
  };
  return { values, errors };
}

export const isValidId = (id) => typeof id === "string" && OBJECT_ID.test(id);

// PATCH /api/admin/users/:id/status   body: { status: "active" | "inactive" }
export function parseUserStatusBody(body) {
  const status = body?.status;
  if (typeof status !== "string" || !USER_STATUSES.includes(status.trim())) {
    return { errors: { status: `Status must be one of: ${USER_STATUSES.join(", ")}.` } };
  }
  return { status: status.trim(), errors: {} };
}

// PATCH /api/admin/companies/:id/verification   body: { status, reason }
// A rejection needs a reason the employer can read. For the other statuses the reason is cleared.
export function parseVerificationBody(body) {
  const errors = {};
  const status = typeof body?.status === "string" ? body.status.trim() : "";
  if (!VERIFICATION_STATUSES.includes(status)) {
    errors.status = `Status must be one of: ${VERIFICATION_STATUSES.join(", ")}.`;
  }
  let reason = "";
  if (body?.reason !== undefined && body.reason !== null && typeof body.reason !== "string") {
    errors.reason = "Reason must be text.";
  } else if (typeof body?.reason === "string") {
    reason = body.reason.trim();
  }
  if (!errors.status && status === "rejected") {
    if (reason.length < VERIFICATION_REASON_MIN) errors.reason = `Give a reason of at least ${VERIFICATION_REASON_MIN} characters.`;
  }
  if (reason.length > VERIFICATION_REASON_MAX) errors.reason = `Reason must be at most ${VERIFICATION_REASON_MAX} characters.`;
  if (status !== "rejected") reason = "";
  return { status, reason, errors };
}