export const WORK_MODES = ["Remote", "Hybrid", "On-site"];
export const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Internship", "Contract"];
export const EXPERIENCE_LEVELS = ["Fresher", "Entry-level", "Experienced"];
export const JOB_STATUSES = ["pending", "approved", "rejected", "closed"];
export const SALARY_CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "AUD", "CAD"];

export const MAX_LIST_ITEMS = 20;
export const MAX_LIST_ITEM_LENGTH = 300;
export const MAX_SALARY = 1000000000;
export const MAX_EXPERIENCE = 50;
export const MAX_VACANCIES = 10000;

export const DEFAULT_PAGE_SIZE = 9;
export const MAX_PAGE_SIZE = 50;
export const MAX_SEARCH_LENGTH = 100;

// Which status may follow which. Anything not listed here is refused.
// Rejected and closed jobs can never be published, so they are always taken down.
export const STATUS_TRANSITIONS = {
  pending: ["approved", "rejected"],
  approved: ["closed", "rejected"],
  rejected: ["pending", "approved"],
  closed: ["approved"],
};

// Deadlines are whole days in Indian time: a job stays open until 23:59:59 IST of that day.
const IST_OFFSET_MINUTES = 330;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function deadlineFromDateString(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return null;
  const date = new Date(`${value}T23:59:59.999+05:30`);
  if (Number.isNaN(date.getTime())) return null;
  // Rejects impossible dates such as 2026-02-31 (which JavaScript would roll over).
  return toDateString(date) === value ? date : null;
}

// The YYYY-MM-DD of a date in Indian time. Used to fill the date input when editing.
export function toDateString(date) {
  const shifted = new Date(new Date(date).getTime() + IST_OFFSET_MINUTES * 60000);
  return shifted.toISOString().slice(0, 10);
}

// The filter that decides what the public may see. It is the only definition of "public".
export const publicJobFilter = (now = new Date()) => ({
  status: "approved",
  isPublished: true,
  applicationDeadline: { $gte: now },
});

export const isJobLive = (job, now = new Date()) =>
  job.status === "approved" && job.isPublished === true && new Date(job.applicationDeadline) >= now;