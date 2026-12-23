import { ENROLLMENT_STATUSES } from "../utils/enrollmentRules.js";

export const OBJECT_ID = /^[a-f0-9]{24}$/i;
const DEFAULT_LIMIT = 9;
const MAX_LIMIT = 50;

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

// Query rules for GET /api/enrollments/my. Non-string values (for example ?page[]=1) are rejected.
export function parseEnrollmentQuery(query) {
  const errors = {};
  const values = {
    page: readInteger(query?.page, "page", { min: 1, max: 100000, fallback: 1 }, errors),
    limit: readInteger(query?.limit, "limit", { min: 1, max: MAX_LIMIT, fallback: DEFAULT_LIMIT }, errors),
    course: "",
    status: "",
  };

  const course = query?.course;
  if (course !== undefined && course !== "") {
    if (typeof course !== "string" || !OBJECT_ID.test(course.trim())) errors.course = "Invalid course ID.";
    else values.course = course.trim();
  }

  const status = query?.status;
  if (status !== undefined && status !== "") {
    if (typeof status !== "string" || !ENROLLMENT_STATUSES.includes(status.trim())) {
      errors.status = `Status must be one of: ${ENROLLMENT_STATUSES.join(", ")}.`;
    } else values.status = status.trim();
  }

  return { values, errors };
}