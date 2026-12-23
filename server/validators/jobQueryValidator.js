import {
  DEFAULT_PAGE_SIZE,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_STATUSES,
  MAX_PAGE_SIZE,
  MAX_SEARCH_LENGTH,
  WORK_MODES,
} from "../utils/jobRules.js";

// How the public lists can be sorted. "deadline" shows the listings that close soonest first.
export const SORT_ORDERS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  deadline: { applicationDeadline: 1, createdAt: -1, _id: -1 },
};
export const SORT_KEYS = Object.keys(SORT_ORDERS);

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;

// Query values arrive as strings (or arrays/objects if someone sends ?a[b]=c). Only plain
// strings are accepted, so query-operator injection such as ?search[$ne]=x is rejected.
const readString = (raw, key, label, errors, max) => {
  if (raw === undefined || raw === "") return undefined;
  if (typeof raw !== "string") {
    errors[key] = `${label} must be text.`;
    return undefined;
  }
  const value = raw.replace(CONTROL_CHARS, " ").replace(/\s+/g, " ").trim();
  if (value.length > max) {
    errors[key] = `${label} must be at most ${max} characters.`;
    return undefined;
  }
  return value || undefined;
};

const readEnum = (raw, key, label, allowed, errors) => {
  if (raw === undefined || raw === "") return undefined;
  if (typeof raw !== "string" || !allowed.includes(raw.trim())) {
    errors[key] = `${label} must be one of: ${allowed.join(", ")}.`;
    return undefined;
  }
  return raw.trim();
};

const readInt = (raw, key, label, fallback, min, max, errors) => {
  if (raw === undefined || raw === "") return fallback;
  if (typeof raw !== "string" || !/^\d{1,6}$/.test(raw.trim()) || Number(raw) < min || Number(raw) > max) {
    errors[key] = `${label} must be a whole number from ${min} to ${max}.`;
    return fallback;
  }
  return Number(raw.trim());
};

export function parsePublicJobQuery(query) {
  const errors = {};
  const q = query ?? {};
  const values = {
    search: readString(q.search, "search", "Search", errors, MAX_SEARCH_LENGTH),
    location: readString(q.location, "location", "Location", errors, 100),
    workMode: readEnum(q.workMode, "workMode", "Work mode", WORK_MODES, errors),
    employmentType: readEnum(q.employmentType, "employmentType", "Employment type", EMPLOYMENT_TYPES, errors),
    experienceLevel: readEnum(q.experienceLevel, "experienceLevel", "Experience level", EXPERIENCE_LEVELS, errors),
    sort: readEnum(q.sort, "sort", "Sort", SORT_KEYS, errors) ?? "newest",
    page: readInt(q.page, "page", "Page", 1, 1, 100000, errors),
    limit: readInt(q.limit, "limit", "Limit", DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE, errors),
  };
  return { values, errors };
}

// The public rules plus a status filter and a published filter. Admins also see drafts.
export function parseAdminJobQuery(query) {
  const { values, errors } = parsePublicJobQuery(query);
  const q = query ?? {};
  values.status = readEnum(q.status, "status", "Status", JOB_STATUSES, errors);
  values.published = readEnum(q.published, "published", "Published", ["true", "false"], errors);
  if (q.limit === undefined || q.limit === "") values.limit = 10;
  return { values, errors };
}