import { formatDate } from "./profile.js";

// Sorting choices shared by the Jobs and Internships lists. The values are what the API accepts.
export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "deadline", label: "Deadline: soonest first" },
];

// Turns a list of plain strings into { label, value } options (value is the same as the label).
export const plainOptions = (list) => list.map((item) => ({ label: item, value: item }));

const DAY_MS = 24 * 60 * 60 * 1000;

// Whole days since the date, or null when the date is missing or invalid.
function daysSince(date) {
  const time = new Date(date).getTime();
  if (!date || Number.isNaN(time)) return null;
  return Math.floor((Date.now() - time) / DAY_MS);
}

// "today", "yesterday", "3 days ago", or the date for anything older than a month.
export function postedAgo(date) {
  const days = daysSince(date);
  if (days === null) return "";
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  if (days < 31) return `${days} days ago`;
  return formatDate(date);
}

// "Posted today", "Posted 3 days ago" or "Posted on <date>".
export function postedLabel(date) {
  const days = daysSince(date);
  if (days === null) return "";
  return days >= 31 ? `Posted on ${postedAgo(date)}` : `Posted ${postedAgo(date)}`;
}