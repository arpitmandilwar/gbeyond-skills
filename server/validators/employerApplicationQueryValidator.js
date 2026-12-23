import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, OBJECT_ID } from "../utils/applicationRules.js";
import { APPLICATION_TYPES, EMPLOYER_STATUSES, FILTER_STATUSES, SEARCH_MAX, SORTS } from "../utils/employerApplicationRules.js";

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

// The type decides which collection is read. It is required on single-application routes.
export function readType(raw, errors, { required }) {
  if (raw === undefined || raw === "") {
    if (required) errors.type = "type is required (job or internship).";
    return "job";
  }
  if (typeof raw !== "string" || !APPLICATION_TYPES.includes(raw.trim())) {
    errors.type = "type must be job or internship.";
    return "job";
  }
  return raw.trim();
}

// Query rules for GET /api/employer/applications. Non-string values (?status[]=x) are rejected.
// The employer is never read from the query. It always comes from the login.
export function parseEmployerApplicationQuery(query) {
  const errors = {};
  const values = {
    type: readType(query?.type, errors, { required: false }),
    page: readInteger(query?.page, "page", { min: 1, max: 100000, fallback: 1 }, errors),
    limit: readInteger(query?.limit, "limit", { min: 1, max: MAX_PAGE_SIZE, fallback: DEFAULT_PAGE_SIZE }, errors),
    status: "",
    opportunity: "",
    search: "",
    sort: "newest",
  };

  const status = query?.status;
  if (status !== undefined && status !== "") {
    if (typeof status !== "string" || !FILTER_STATUSES.includes(status.trim())) {
      errors.status = `Status must be one of: ${FILTER_STATUSES.join(", ")}.`;
    } else values.status = status.trim();
  }

  const opportunity = query?.opportunity;
  if (opportunity !== undefined && opportunity !== "") {
    if (typeof opportunity !== "string" || !OBJECT_ID.test(opportunity.trim())) errors.opportunity = "Invalid opportunity ID.";
    else values.opportunity = opportunity.trim();
  }

  const search = query?.search;
  if (search !== undefined && search !== "") {
    if (typeof search !== "string") errors.search = "Search must be text.";
    else if (search.trim().length > SEARCH_MAX) errors.search = `Search must be at most ${SEARCH_MAX} characters.`;
    else values.search = search.trim();
  }

  const sort = query?.sort;
  if (sort !== undefined && sort !== "") {
    if (typeof sort !== "string" || !SORTS.includes(sort.trim())) errors.sort = `Sort must be one of: ${SORTS.join(", ")}.`;
    else values.sort = sort.trim();
  }

  return { values, errors };
}

// PATCH body: { status }. Only the four employer statuses are accepted.
export function parseStatusBody(body) {
  const status = body?.status;
  if (typeof status !== "string" || !EMPLOYER_STATUSES.includes(status.trim())) {
    return { errors: { status: `Status must be one of: ${EMPLOYER_STATUSES.join(", ")}.` } };
  }
  return { status: status.trim(), errors: {} };
}