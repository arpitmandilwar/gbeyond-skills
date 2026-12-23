import { SKILL_PATTERN } from "../utils/userRules.js";
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_STATUSES,
  MAX_EXPERIENCE,
  MAX_LIST_ITEMS,
  MAX_LIST_ITEM_LENGTH,
  MAX_SALARY,
  MAX_VACANCIES,
  SALARY_CURRENCIES,
  STATUS_TRANSITIONS,
  WORK_MODES,
  deadlineFromDateString,
} from "../utils/jobRules.js";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_SLUG_LENGTH = 100;

// The only fields an admin request may contain. Anything else (status, createdBy, id, ...) is
// refused, which is what prevents mass assignment. Status changes use the PATCH route.
const EDITABLE_FIELDS = [
  "title", "slug", "companyName", "companyLogo", "description", "responsibilities", "requirements",
  "requiredSkills", "location", "workMode", "employmentType", "experienceLevel", "minExperience",
  "maxExperience", "salaryMin", "salaryMax", "salaryCurrency", "applicationDeadline", "vacancies",
  "applicationUrl", "benefits",
];

const URL_PATTERN = /^https?:\/\/[^\s]+$/i;
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

// Anything that is not a string becomes "", so objects and arrays can never get through.
const clean = (value) =>
  typeof value === "string" ? value.replace(CONTROL_CHARS, "").replace(/\r\n/g, "\n").trim() : "";
const oneLine = (value) => clean(value).replace(/\s+/g, " ");
const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function slugify(text) {
  return clean(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, "");
}

function readText(raw, key, label, { min = 1, max, multiline = false }, errors) {
  const value = multiline ? clean(raw) : oneLine(raw);
  if (value.length < min || value.length > max) {
    errors[key] = `${label} must be ${min} to ${max} characters.`;
  }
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

// Accepts a number or a numeric string. Empty means "not given" (null).
function readNumber(raw, key, label, { min = 0, max, integer = false, decimals = 0 }, errors) {
  if (raw === undefined || raw === null || raw === "") return null;
  let value = NaN;
  if (typeof raw === "number") value = raw;
  else if (typeof raw === "string" && /^\d{1,10}(\.\d{1,2})?$/.test(raw.trim())) value = Number(raw.trim());

  const tooPrecise = decimals === 0 ? !Number.isInteger(value) : Math.round(value * 10 ** decimals) / 10 ** decimals !== value;
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value)) || tooPrecise) {
    errors[key] = `${label} must be ${integer || decimals === 0 ? "a whole number" : "a number (one decimal at most)"} from ${min} to ${max}.`;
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

// Validates an admin job request (used for both create and update).
// Returns cleaned values, the deadline as a Date, whether the slug was typed by the admin,
// and an object of field errors. No errors means the input is valid.
export function validateJobInput(body) {
  if (!isPlainObject(body)) {
    return { values: {}, errors: { form: "Send the job as a JSON object." }, slugProvided: false };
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
    employmentType: readEnum(body.employmentType, "employmentType", "Employment type", EMPLOYMENT_TYPES, errors),
    experienceLevel: readEnum(body.experienceLevel, "experienceLevel", "Experience level", EXPERIENCE_LEVELS, errors),
    applicationUrl: readUrl(body.applicationUrl, "applicationUrl", "Application link", errors),
    benefits: readList(body.benefits, "benefits", "Benefits", MAX_LIST_ITEM_LENGTH, errors),
  };

  // Experience (years)
  const minExperience = readNumber(body.minExperience, "minExperience", "Minimum experience", { max: MAX_EXPERIENCE, decimals: 1 }, errors);
  values.minExperience = minExperience ?? 0;
  values.maxExperience = readNumber(body.maxExperience, "maxExperience", "Maximum experience", { max: MAX_EXPERIENCE, decimals: 1 }, errors);
  if (!errors.maxExperience && values.maxExperience !== null && values.maxExperience < values.minExperience) {
    errors.maxExperience = "Maximum experience cannot be lower than minimum experience.";
  }

  // Salary
  values.salaryMin = readNumber(body.salaryMin, "salaryMin", "Minimum salary", { max: MAX_SALARY }, errors);
  values.salaryMax = readNumber(body.salaryMax, "salaryMax", "Maximum salary", { max: MAX_SALARY }, errors);
  if (!errors.salaryMax && values.salaryMin !== null && values.salaryMax !== null && values.salaryMax < values.salaryMin) {
    errors.salaryMax = "Maximum salary cannot be lower than minimum salary.";
  }
  const currency = body.salaryCurrency === undefined || body.salaryCurrency === "" ? "INR" : body.salaryCurrency;
  values.salaryCurrency = typeof currency === "string" ? currency.trim().toUpperCase() : "";
  if (!SALARY_CURRENCIES.includes(values.salaryCurrency)) {
    errors.salaryCurrency = `Currency must be one of: ${SALARY_CURRENCIES.join(", ")}.`;
    values.salaryCurrency = "INR";
  }

  // Vacancies
  const vacanciesRaw = body.vacancies === undefined ? 1 : body.vacancies;
  if (vacanciesRaw === null || vacanciesRaw === "") {
    errors.vacancies = `Vacancies is required (1 to ${MAX_VACANCIES}).`;
    values.vacancies = 1;
  } else {
    values.vacancies = readNumber(vacanciesRaw, "vacancies", "Vacancies", { min: 1, max: MAX_VACANCIES, integer: true }, errors) ?? 1;
  }

  // Deadline: a real calendar date written as YYYY-MM-DD.
  const deadline = deadlineFromDateString(typeof body.applicationDeadline === "string" ? body.applicationDeadline.trim() : "");
  if (!deadline) errors.applicationDeadline = "Enter a valid application deadline (YYYY-MM-DD).";
  else if (deadline.getFullYear() > new Date().getFullYear() + 3) errors.applicationDeadline = "The deadline is too far in the future.";
  values.applicationDeadline = deadline;

  // A missing slug is generated from the title and the company.
  const providedSlug = clean(body.slug).toLowerCase();
  values.slug = providedSlug || slugify(`${values.title} ${values.companyName}`);
  if (!values.slug || values.slug.length > MAX_SLUG_LENGTH || !SLUG_PATTERN.test(values.slug)) {
    errors.slug = "Slug may use lowercase letters, numbers and single hyphens only (up to 100 characters).";
  }

  return { values, errors, slugProvided: providedSlug !== "" };
}

const MAX_NOTE_LENGTH = 500;

// PATCH /api/admin/jobs/:id/status. Allowed keys: status, isPublished, moderationNote.
export function validateStatusInput(body) {
  if (!isPlainObject(body)) return { values: {}, errors: { form: "Send a JSON object." } };

  const errors = {};
  const unexpected = Object.keys(body).filter((key) => !["status", "isPublished", "moderationNote"].includes(key));
  if (unexpected.length > 0) errors.form = `These fields cannot be set: ${unexpected.slice(0, 5).map((k) => k.slice(0, 40)).join(", ")}.`;

  const values = {};
  if (body.status !== undefined) {
    if (typeof body.status !== "string" || !JOB_STATUSES.includes(body.status)) {
      errors.status = `Status must be one of: ${JOB_STATUSES.join(", ")}.`;
    } else values.status = body.status;
  }
  if (body.isPublished !== undefined) {
    if (typeof body.isPublished !== "boolean") errors.isPublished = "This must be true or false.";
    else values.isPublished = body.isPublished;
  }
  if (body.moderationNote !== undefined) {
    const note = oneLine(body.moderationNote);
    if (typeof body.moderationNote !== "string" || note.length > MAX_NOTE_LENGTH) {
      errors.moderationNote = `The note must be text of up to ${MAX_NOTE_LENGTH} characters.`;
    } else values.moderationNote = note;
  }
  if (!errors.form && values.status === undefined && values.isPublished === undefined && values.moderationNote === undefined && Object.keys(errors).length === 0) {
    errors.form = "Send a status, isPublished or moderationNote.";
  }
  return { values, errors };
}

export const canChangeStatus = (from, to) => from === to || (STATUS_TRANSITIONS[from] ?? []).includes(to);