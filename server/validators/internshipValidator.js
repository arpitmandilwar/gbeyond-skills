import { SKILL_PATTERN } from "../utils/userRules.js";
import {
  DURATION_UNITS,
  INTERNSHIP_TYPES,
  MAX_DURATION,
  MAX_LIST_ITEMS,
  MAX_LIST_ITEM_LENGTH,
  MAX_STIPEND,
  MAX_VACANCIES,
  STIPEND_CURRENCIES,
  WORK_MODES,
  deadlineFromDateString,
  startDateFromString,
  toDateString,
  toDurationWeeks,
} from "../utils/internshipRules.js";
import { SLUG_PATTERN, slugify } from "./jobValidator.js";

export { SLUG_PATTERN };
const MAX_SLUG_LENGTH = 100;

// The only fields an admin request may contain. Anything else (status, createdBy, durationWeeks, ...)
// is refused, which is what prevents mass assignment. Status changes use the PATCH route.
export const EDITABLE_FIELDS = [
  "title", "slug", "companyName", "companyLogo", "description", "responsibilities", "requirements",
  "requiredSkills", "location", "workMode", "duration", "durationUnit", "stipendAmount", "stipendCurrency",
  "isPaid", "internshipType", "applicationDeadline", "startDate", "vacancies", "applicationUrl", "benefits",
];

const URL_PATTERN = /^https?:\/\/[^\s]+$/i;
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

// Anything that is not a string becomes "", so objects and arrays can never get through.
const clean = (value) =>
  typeof value === "string" ? value.replace(CONTROL_CHARS, "").replace(/\r\n/g, "\n").trim() : "";
const oneLine = (value) => clean(value).replace(/\s+/g, " ");
const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

function readText(raw, key, label, { min = 1, max, multiline = false }, errors) {
  const value = multiline ? clean(raw) : oneLine(raw);
  if (value.length < min || value.length > max) errors[key] = `${label} must be ${min} to ${max} characters.`;
  return value;
}

function readUrl(raw, key, label, errors) {
  if (raw === undefined || raw === null || raw === "") return "";
  const value = clean(raw);
  if (value.length > 500 || !URL_PATTERN.test(value)) {
    errors[key] = `${label} must be a web address starting with http:// or https://.`;
    return "";
  }
  return value;
}

function readEnum(raw, key, label, allowed, errors) {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!allowed.includes(value)) {
    errors[key] = `${label} must be one of: ${allowed.join(", ")}.`;
    return "";
  }
  return value;
}

// A whole number, given as a number or a numeric string. Empty means "not given" (null).
function readInteger(raw, key, label, { min, max }, errors) {
  if (raw === undefined || raw === null || raw === "") return null;
  let value = NaN;
  if (typeof raw === "number") value = raw;
  else if (typeof raw === "string" && /^\d{1,10}$/.test(raw.trim())) value = Number(raw.trim());
  if (!Number.isInteger(value) || value < min || value > max) {
    errors[key] = `${label} must be a whole number from ${min} to ${max}.`;
    return null;
  }
  return value;
}

function readList(raw, key, label, maxLength, errors, pattern) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    errors[key] = `${label} must be a list.`;
    return [];
  }
  if (raw.length > 100) {
    errors[key] = `${label}: at most ${MAX_LIST_ITEMS} items are allowed.`;
    return [];
  }
  const seen = new Set();
  const items = [];
  for (const entry of raw) {
    if (typeof entry !== "string") {
      errors[key] = `Each item in ${label} must be text.`;
      return [];
    }
    const item = oneLine(entry);
    if (!item) continue;
    if (item.length > maxLength || (pattern && !pattern.test(item))) {
      errors[key] = pattern
        ? `Each skill must be up to ${maxLength} characters and use letters, numbers or + # . - / & ( ).`
        : `Each item in ${label} must be up to ${maxLength} characters.`;
      return [];
    }
    const id = item.toLowerCase();
    if (seen.has(id)) continue; // duplicates are dropped
    seen.add(id);
    items.push(item);
  }
  if (items.length > MAX_LIST_ITEMS) errors[key] = `${label}: at most ${MAX_LIST_ITEMS} items are allowed.`;
  return items;
}

// Validates an admin internship request (used for both create and update).
// Returns cleaned values, whether the slug was typed by the admin, and field errors.
export function validateInternshipInput(body) {
  if (!isPlainObject(body)) {
    return { values: {}, errors: { form: "Send the internship as a JSON object." }, slugProvided: false };
  }

  const errors = {};
  const unexpected = Object.keys(body).filter((key) => !EDITABLE_FIELDS.includes(key));
  if (unexpected.length > 0) {
    errors.form = `These fields cannot be set: ${unexpected.slice(0, 5).map((k) => k.slice(0, 40)).join(", ")}.`;
  }

  const values = {
    title: readText(body.title, "title", "Title", { min: 3, max: 120 }, errors),
    companyName: readText(body.companyName, "companyName", "Company name", { min: 2, max: 100 }, errors),
    companyLogo: readUrl(body.companyLogo, "companyLogo", "Company logo", errors),
    description: readText(body.description, "description", "Description", { min: 20, max: 5000, multiline: true }, errors),
    responsibilities: readList(body.responsibilities, "responsibilities", "Responsibilities", MAX_LIST_ITEM_LENGTH, errors),
    requirements: readList(body.requirements, "requirements", "Requirements", MAX_LIST_ITEM_LENGTH, errors),
    requiredSkills: readList(body.requiredSkills, "requiredSkills", "Required skills", 40, errors, SKILL_PATTERN),
    location: readText(body.location, "location", "Location", { min: 2, max: 100 }, errors),
    workMode: readEnum(body.workMode, "workMode", "Work mode", WORK_MODES, errors),
    internshipType: readEnum(body.internshipType, "internshipType", "Internship type", INTERNSHIP_TYPES, errors),
    applicationUrl: readUrl(body.applicationUrl, "applicationUrl", "Application link", errors),
    benefits: readList(body.benefits, "benefits", "Benefits", MAX_LIST_ITEM_LENGTH, errors),
  };

  // Duration
  values.durationUnit = readEnum(body.durationUnit, "durationUnit", "Duration unit", DURATION_UNITS, errors);
  const maxDuration = MAX_DURATION[values.durationUnit] ?? 52;
  values.duration = readInteger(body.duration, "duration", "Duration", { min: 1, max: maxDuration }, errors);
  if (values.duration === null && !errors.duration) errors.duration = "Duration is required.";
  values.durationWeeks = values.duration && values.durationUnit ? toDurationWeeks(values.duration, values.durationUnit) : 1;

  // Paid or unpaid must always be said clearly. Only a boolean is accepted.
  if (typeof body.isPaid !== "boolean") {
    errors.isPaid = "Say whether this internship is paid or unpaid.";
    values.isPaid = false;
  } else values.isPaid = body.isPaid;

  values.stipendAmount = readInteger(body.stipendAmount, "stipendAmount", "Stipend", { min: 1, max: MAX_STIPEND }, errors);
  if (!errors.stipendAmount && !values.isPaid && values.stipendAmount !== null) {
    errors.stipendAmount = "An unpaid internship cannot have a stipend amount.";
  }
  const currency = body.stipendCurrency === undefined || body.stipendCurrency === "" ? "INR" : body.stipendCurrency;
  values.stipendCurrency = typeof currency === "string" ? currency.trim().toUpperCase() : "";
  if (!STIPEND_CURRENCIES.includes(values.stipendCurrency)) {
    errors.stipendCurrency = `Currency must be one of: ${STIPEND_CURRENCIES.join(", ")}.`;
    values.stipendCurrency = "INR";
  }

  // Vacancies
  const vacanciesRaw = body.vacancies === undefined ? 1 : body.vacancies;
  if (vacanciesRaw === null || vacanciesRaw === "") {
    errors.vacancies = `Vacancies is required (1 to ${MAX_VACANCIES}).`;
    values.vacancies = 1;
  } else {
    values.vacancies = readInteger(vacanciesRaw, "vacancies", "Vacancies", { min: 1, max: MAX_VACANCIES }, errors) ?? 1;
  }

  // Dates: real calendar days written as YYYY-MM-DD.
  const deadline = deadlineFromDateString(typeof body.applicationDeadline === "string" ? body.applicationDeadline.trim() : "");
  if (!deadline) errors.applicationDeadline = "Enter a valid application deadline (YYYY-MM-DD).";
  else if (deadline.getFullYear() > new Date().getFullYear() + 3) errors.applicationDeadline = "The deadline is too far in the future.";
  values.applicationDeadline = deadline;

  values.startDate = null;
  if (body.startDate !== undefined && body.startDate !== null && body.startDate !== "") {
    const start = startDateFromString(typeof body.startDate === "string" ? body.startDate.trim() : "");
    if (!start) errors.startDate = "Enter a valid start date (YYYY-MM-DD) or leave it empty.";
    else if (start.getFullYear() > new Date().getFullYear() + 5) errors.startDate = "The start date is too far in the future.";
    else if (deadline && toDateString(start) < toDateString(deadline)) errors.startDate = "The start date cannot be before the application deadline.";
    else values.startDate = start;
  }

  // A missing slug is generated from the title and the company.
  const providedSlug = clean(body.slug).toLowerCase();
  values.slug = providedSlug || slugify(`${values.title} ${values.companyName}`);
  if (!values.slug || values.slug.length > MAX_SLUG_LENGTH || !SLUG_PATTERN.test(values.slug)) {
    errors.slug = "Slug may use lowercase letters, numbers and single hyphens only (up to 100 characters).";
  }

  return { values, errors, slugProvided: providedSlug !== "" };
}