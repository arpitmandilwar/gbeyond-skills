import { parseCourseQuery } from "./courseQueryValidator.js";

const STATUSES = ["all", "published", "draft"];

// The public query rules plus a status filter (all, published or draft).
export function parseAdminCourseQuery(query) {
  const { values, errors } = parseCourseQuery(query);

  let status = "all";
  const raw = query?.status;
  if (raw !== undefined && raw !== "") {
    if (typeof raw !== "string" || !STATUSES.includes(raw.trim())) {
      errors.status = `Status must be one of: ${STATUSES.join(", ")}.`;
    } else {
      status = raw.trim();
    }
  }

  return { values: { ...values, status }, errors };
}