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

// Query rules for GET /api/internship-applications/my. Non-string values (for example ?page[]=1) are rejected.
// The student is never read from the query. It always comes from the login.
export function parseInternshipApplicationQuery(query) {
  const errors = {};
  const values = {
    page: readInteger(query?.page, "page", { min: 1, max: 100000, fallback: 1 }, errors),
    limit: readInteger(query?.limit, "limit", { min: 1, max: MAX_PAGE_SIZE, fallback: DEFAULT_PAGE_SIZE }, errors),
    internship: "",
    status: "",
  };

  const internship = query?.internship;
  if (internship !== undefined && internship !== "") {
    if (typeof internship !== "string" || !OBJECT_ID.test(internship.trim())) errors.internship = "Invalid internship ID.";
    else values.internship = internship.trim();
  }

  const status = query?.status;
  if (status !== undefined && status !== "") {
    if (typeof status !== "string" || !APPLICATION_STATUSES.includes(status.trim())) {
      errors.status = `Status must be one of: ${APPLICATION_STATUSES.join(", ")}.`;
    } else values.status = status.trim();
  }

  return { values, errors };
}