import {
  DATE_PATTERN,
  DEFAULT_PAGE_SIZE,
  JOB_STATUSES,
  MAX_LIST_ITEMS,
  MAX_LIST_ITEM_LENGTH,
  MAX_PAGE_SIZE,
  MAX_SEARCH_LENGTH,
  MAX_VACANCIES,
  SALARY_CURRENCIES,
  STATUS_TRANSITIONS,
  WORK_MODES,
  deadlineFromDateString,
  toDateString,
} from "./jobRules.js";

// Shared with the job rules, so jobs and internships always follow the same moderation flow.
export {
  DEFAULT_PAGE_SIZE,
  JOB_STATUSES as INTERNSHIP_STATUSES,
  MAX_LIST_ITEMS,
  MAX_LIST_ITEM_LENGTH,
  MAX_PAGE_SIZE,
  MAX_SEARCH_LENGTH,
  MAX_VACANCIES,
  SALARY_CURRENCIES as STIPEND_CURRENCIES,
  STATUS_TRANSITIONS,
  WORK_MODES,
  deadlineFromDateString,
  toDateString,
};

export const INTERNSHIP_TYPES = ["Summer", "Winter", "Part-time", "Full-time", "Other"];
export const DURATION_UNITS = ["weeks", "months"];
export const MAX_DURATION = { weeks: 52, months: 12 };
export const MAX_STIPEND = 1000000; // per month

// Duration filter. Every internship also stores its length in weeks (durationWeeks) so that
// "2 months" and "8 weeks" can be compared. One month is counted as 52 / 12 weeks.
export const DURATION_FILTERS = {
  "up-to-1-month": { $lte: 4 },
  "1-to-3-months": { $gte: 5, $lte: 13 },
  "3-to-6-months": { $gte: 14, $lte: 26 },
  "over-6-months": { $gte: 27 },
};

export const toDurationWeeks = (duration, unit) => (unit === "months" ? Math.round((duration * 52) / 12) : duration);

// A start date is a whole calendar day in Indian time, stored as the start of that day.
export function startDateFromString(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000+05:30`);
  if (Number.isNaN(date.getTime())) return null;
  return toDateString(date) === value ? date : null; // rejects impossible dates such as 2026-02-31
}

// The only definition of "public": approved, published and not past its deadline.
export const publicInternshipFilter = (now = new Date()) => ({
  status: "approved",
  isPublished: true,
  applicationDeadline: { $gte: now },
});

export const isInternshipLive = (item, now = new Date()) =>
  item.status === "approved" && item.isPublished === true && new Date(item.applicationDeadline) >= now;