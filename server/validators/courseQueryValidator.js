import {
  COURSE_LEVELS,
  DEFAULT_PAGE_SIZE,
  MAX_CATEGORY_LENGTH,
  MAX_PAGE_SIZE,
  MAX_SEARCH_LENGTH,
} from "../utils/courseRules.js";

// Query values arrive as strings. Repeated keys (?level=a&level=b) arrive as arrays and
// nested keys as objects, so anything that is not a plain string is rejected, never queried.
const isMissing = (value) => value === undefined;

function readText(raw, label, maxLength, errors, key) {
  if (isMissing(raw)) return "";
  if (typeof raw !== "string") {
    errors[key] = `${label} must be a single text value.`;
    return "";
  }
  const value = raw.trim().replace(/\s+/g, " ");
  if (value.length > maxLength) {
    errors[key] = `${label} must be ${maxLength} characters or fewer.`;
    return "";
  }
  return value;
}

function readInteger(raw, label, { min, max, fallback }, errors, key) {
  if (isMissing(raw) || raw === "") return fallback;
  if (typeof raw !== "string" || !/^\d{1,9}$/.test(raw.trim())) {
    errors[key] = `${label} must be a whole number.`;
    return fallback;
  }
  const value = Number(raw.trim());
  if (value < min || value > max) {
    errors[key] = `${label} must be between ${min} and ${max}.`;
    return fallback;
  }
  return value;
}

// Returns cleaned values and an object of field errors. No errors means the query is valid.
export function parseCourseQuery(query) {
  const input = query && typeof query === "object" ? query : {};
  const errors = {};

  const search = readText(input.search, "Search", MAX_SEARCH_LENGTH, errors, "search");
  const category = readText(input.category, "Category", MAX_CATEGORY_LENGTH, errors, "category");
  const level = readText(input.level, "Level", 20, errors, "level");
  if (level && !COURSE_LEVELS.includes(level)) {
    errors.level = `Level must be one of: ${COURSE_LEVELS.join(", ")}.`;
  }

  const page = readInteger(input.page, "Page", { min: 1, max: 100000, fallback: 1 }, errors, "page");
  const limit = readInteger(
    input.limit,
    "Limit",
    { min: 1, max: MAX_PAGE_SIZE, fallback: DEFAULT_PAGE_SIZE },
    errors,
    "limit"
  );

  return { values: { search, category, level, page, limit }, errors };
}