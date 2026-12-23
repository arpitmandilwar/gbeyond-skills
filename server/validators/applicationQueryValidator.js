import {
  APPLICATION_STATUSES,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  OBJECT_ID,
} from "../utils/applicationRules.js";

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

// Query rules for GET /api/applications/my. Non-string values (for example ?page[]=1) are rejected.
// The student is never read from the query. It always comes from the login.
export function parseApplicationQuery(query) {
  const errors = {};
  const values = {
    page: readInteger(query?.page, "page", { min: 1, max: 100000, fallback: 1 }, errors),
    limit: readInteger(query?.limit, "limit", { min: 1, max: MAX_PAGE_SIZE, fallback: DEFAULT_PAGE_SIZE }, errors),
    job: "",
    status: "",
  };

  const job = query?.job;
  if (job !== undefined && job !== "") {
    if (typeof job !== "string" || !OBJECT_ID.test(job.trim())) errors.job = "Invalid job ID.";
    else values.job = job.trim();
  }

  const status = query?.status;
  if (status !== undefined && status !== "") {
    if (typeof status !== "string" || !APPLICATION_STATUSES.includes(status.trim())) {
      errors.status = `Status must be one of: ${APPLICATION_STATUSES.join(", ")}.`;
    } else values.status = status.trim();
  }

  return { values, errors };
}