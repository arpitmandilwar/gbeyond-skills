import {
  COURSE_LEVELS,
  MAX_LESSONS_PER_SECTION,
  MAX_LIST_ITEMS,
  MAX_PRICE,
  MAX_SECTIONS,
  MAX_SKILL_LENGTH,
  MAX_SLUG_LENGTH,
  MAX_TEXT_ITEM_LENGTH,
  SLUG_PATTERN,
} from "../utils/courseRules.js";
import { SKILL_PATTERN } from "../utils/userRules.js";

// The only fields an admin request may contain. Anything else (id, createdAt, ...) is refused,
// which is what prevents mass assignment.
const EDITABLE_FIELDS = [
  "title",
  "slug",
  "shortDescription",
  "description",
  "category",
  "level",
  "instructor",
  "thumbnail",
  "price",
  "originalPrice",
  "duration",
  "language",
  "skills",
  "prerequisites",
  "learningOutcomes",
  "syllabus",
  "isPublished",
  "isDemo",
];

const URL_PATTERN = /^https?:\/\/[^\s]+$/i;
// Control characters are removed. Normal text, tabs and line breaks are kept.
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

// Anything that is not a string becomes "", so objects and arrays can never get through.
const clean = (value) =>
  typeof value === "string" ? value.replace(CONTROL_CHARS, "").replace(/\r\n/g, "\n").trim() : "";
const oneLine = (value) => clean(value).replace(/\s+/g, " ");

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
    errors[key] = min <= 1 ? `${label} is required (up to ${max} characters).` : `${label} must be ${min} to ${max} characters.`;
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

function readPrice(raw, key, label, errors) {
  if (raw === undefined || raw === null || raw === "") return 0;
  let value = NaN;
  if (typeof raw === "number") value = raw;
  else if (typeof raw === "string" && /^\d{1,7}(\.\d{1,2})?$/.test(raw.trim())) value = Number(raw.trim());

  if (!Number.isFinite(value) || value < 0 || value > MAX_PRICE) {
    errors[key] = `${label} must be a number from 0 to ${MAX_PRICE}.`;
    return 0;
  }
  return Math.round(value * 100) / 100;
}

function readList(raw, key, label, maxLength, errors, pattern) {
  if (raw === undefined) return [];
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

const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

function readSyllabus(raw, errors) {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    errors.syllabus = "Syllabus must be a list of sections.";
    return [];
  }
  if (raw.length > MAX_SECTIONS) {
    errors.syllabus = `A course can have at most ${MAX_SECTIONS} syllabus sections.`;
    return [];
  }

  return raw.map((entry, i) => {
    const section = isPlainObject(entry) ? entry : {};
    const title = oneLine(section.title);
    if (title.length < 2 || title.length > 150) {
      errors[`syllabus.${i}.title`] = "Section title must be 2 to 150 characters.";
    }

    let lessonsRaw = section.lessons === undefined ? [] : section.lessons;
    if (!Array.isArray(lessonsRaw)) {
      errors[`syllabus.${i}.lessons`] = "Lessons must be a list.";
      lessonsRaw = [];
    }
    if (lessonsRaw.length > MAX_LESSONS_PER_SECTION) {
      errors[`syllabus.${i}.lessons`] = `A section can have at most ${MAX_LESSONS_PER_SECTION} lessons.`;
      lessonsRaw = [];
    }

    const lessons = lessonsRaw.map((lessonEntry, j) => {
      const lesson = isPlainObject(lessonEntry) ? lessonEntry : {};
      const path = `syllabus.${i}.lessons.${j}`;

      const lessonTitle = oneLine(lesson.title);
      if (lessonTitle.length < 2 || lessonTitle.length > 150) {
        errors[`${path}.title`] = "Lesson title must be 2 to 150 characters.";
      }
      const description = oneLine(lesson.description);
      if (description.length > 500) errors[`${path}.description`] = "Lesson description must be 500 characters or fewer.";
      const duration = oneLine(lesson.duration);
      if (duration.length > 30) errors[`${path}.duration`] = "Lesson duration must be 30 characters or fewer.";
      const videoUrl = readUrl(lesson.videoUrl, `${path}.videoUrl`, "Video link", errors);

      // The lesson ID is optional. It is only used to keep an existing lesson's ID when a course
      // is edited, and the controller checks it against the course's real lessons.
      const rawId = typeof lesson.id === "string" ? lesson.id.trim().toLowerCase() : "";
      const id = /^[a-f0-9]{24}$/.test(rawId) ? rawId : "";

      return { id, title: lessonTitle, description, duration, videoUrl };
    });

    return { title, lessons };
  });
}

// Validates an admin course request. Returns cleaned values and an object of field errors
// (nested fields use paths such as "syllabus.0.lessons.1.title"). No errors means it is valid.
export function validateCourseInput(body) {
  if (!isPlainObject(body)) {
    return { values: {}, errors: { form: "Send the course as a JSON object." } };
  }

  const errors = {};

  const unexpected = Object.keys(body).filter((key) => !EDITABLE_FIELDS.includes(key));
  if (unexpected.length > 0) {
    errors.form = `These fields cannot be set: ${unexpected.slice(0, 5).map((k) => k.slice(0, 40)).join(", ")}.`;
  }

  const values = {
    title: readText(body.title, "title", "Title", { min: 3, max: 120 }, errors),
    shortDescription: readText(body.shortDescription, "shortDescription", "Short description", { min: 10, max: 200 }, errors),
    description: readText(body.description, "description", "Description", { min: 20, max: 5000, multiline: true }, errors),
    category: readText(body.category, "category", "Category", { min: 2, max: 50 }, errors),
    instructor: readText(body.instructor, "instructor", "Instructor", { min: 2, max: 100 }, errors),
    duration: readText(body.duration, "duration", "Duration", { min: 1, max: 50 }, errors),
  };

  // A missing slug is generated from the title.
  const providedSlug = clean(body.slug).toLowerCase();
  values.slug = providedSlug || slugify(values.title);
  if (!values.slug || values.slug.length > MAX_SLUG_LENGTH || !SLUG_PATTERN.test(values.slug)) {
    errors.slug = "Slug may only contain lowercase letters, numbers and single hyphens.";
  }

  const level = oneLine(body.level);
  if (!COURSE_LEVELS.includes(level)) errors.level = `Level must be one of: ${COURSE_LEVELS.join(", ")}.`;
  values.level = level;

  values.thumbnail = readUrl(body.thumbnail, "thumbnail", "Thumbnail", errors);

  values.language = oneLine(body.language) || "English";
  if (values.language.length > 30) errors.language = "Language must be 30 characters or fewer.";

  values.price = readPrice(body.price, "price", "Price", errors);
  values.originalPrice = readPrice(body.originalPrice, "originalPrice", "Original price", errors);
  if (!errors.price && !errors.originalPrice && values.originalPrice !== 0 && values.originalPrice < values.price) {
    errors.originalPrice = "Original price cannot be lower than the price.";
  }

  values.skills = readList(body.skills, "skills", "Skills", MAX_SKILL_LENGTH, errors, SKILL_PATTERN);
  values.prerequisites = readList(body.prerequisites, "prerequisites", "Prerequisites", MAX_TEXT_ITEM_LENGTH, errors);
  values.learningOutcomes = readList(body.learningOutcomes, "learningOutcomes", "Learning outcomes", MAX_TEXT_ITEM_LENGTH, errors);
  values.syllabus = readSyllabus(body.syllabus, errors);

  for (const flag of ["isPublished", "isDemo"]) {
    if (body[flag] === undefined) continue;
    if (typeof body[flag] !== "boolean") errors[flag] = "This must be true or false.";
    else values[flag] = body[flag];
  }

  return { values, errors };
}