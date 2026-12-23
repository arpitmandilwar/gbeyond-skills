import { APPLICATION_STATUSES, OBJECT_ID } from "../utils/applicationRules.js";
import {
  APPLICATION_SORTS,
  APPLICATION_TYPES,
  DEFAULT_LIMIT,
  MAX_LIMIT,
  MAX_MERGE_WINDOW,
  MODERATION_ACTIONS,
  REASON_MAX,
  REASON_MIN,
  SEARCH_MAX,
} from "../utils/moderationRules.js";

export const isValidId = (id) => typeof id === "string" && OBJECT_ID.test(id);

const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// PATCH /api/admin/jobs/:id/moderation   body: { action: "approve" | "reject" | "close", reason? }
// A rejection needs a reason the employer can read. A close may have one. An approval never has one.
export function parseModerationBody(body) {
  const errors = {};
  if (!isPlainObject(body)) return { errors: { form: "Send a JSON object." } };

  const unexpected = Object.keys(body).filter((key) => !["action", "reason"].includes(key));
  if (unexpected.length > 0) errors.form = `These fields cannot be set: ${unexpected.slice(0, 5).map((k) => k.slice(0, 40)).join(", ")}.`;

  const action = typeof body.action === "string" ? body.action.trim() : "";
  if (!MODERATION_ACTIONS.includes(action)) errors.action = `Action must be one of: ${MODERATION_ACTIONS.join(", ")}.`;

  let reason = "";
  if (body.reason !== undefined && body.reason !== null && typeof body.reason !== "string") {
    errors.reason = "Reason must be text.";
  } else if (typeof body.reason === "string") {
    reason = body.reason.trim();
  }
  if (reason.length > REASON_MAX) errors.reason = `Reason must be at most ${REASON_MAX} characters.`;
  if (!errors.action && !errors.reason && action === "reject" && reason.length < REASON_MIN) {
    errors.reason = `Give a reason of at least ${REASON_MIN} characters.`;
  }
  if (action === "approve") reason = "";
  return { action, reason, errors };
}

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

// GET /api/admin/applications?type=&status=&search=&sort=&page=&limit=
export function parseAdminApplicationQuery(query) {
  const errors = {};
  const q = query ?? {};
  const values = {
    page: readInteger(q.page, "page", { min: 1, max: 100000, fallback: 1 }, errors),
    limit: readInteger(q.limit, "limit", { min: 1, max: MAX_LIMIT, fallback: DEFAULT_LIMIT }, errors),
    type: readChoice(q.type, "type", APPLICATION_TYPES, errors),
    status: readChoice(q.status, "status", APPLICATION_STATUSES, errors),
    sort: readChoice(q.sort, "sort", APPLICATION_SORTS, errors) || "newest",
    search: "",
  };
  if (q.search !== undefined && q.search !== "") {
    if (typeof q.search !== "string") errors.search = "Search must be text.";
    else if (q.search.trim().length > SEARCH_MAX) errors.search = `Search must be at most ${SEARCH_MAX} characters.`;
    else values.search = q.search.trim();
  }
  if (!values.type && !errors.page && !errors.limit && values.page * values.limit > MAX_MERGE_WINDOW) {
    errors.page = `Choose Jobs or Internships to go beyond the first ${MAX_MERGE_WINDOW} results, or narrow your search.`;
  }
  return { values, errors };
}