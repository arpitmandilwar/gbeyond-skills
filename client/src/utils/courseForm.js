import { slugify } from "./slugify.js";

export const COURSE_LEVELS = ["Beginner", "Intermediate", "Advanced"];

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const URL_PATTERN = /^https?:\/\/\S+$/i;
const PRICE_PATTERN = /^\d{1,7}(\.\d{1,2})?$/;
const SKILL_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N}\s+#.\-/&()]*$/u;
const MAX_PRICE = 1000000;

export const emptyLesson = () => ({ title: "", description: "", duration: "", videoUrl: "" });
export const emptySection = () => ({ title: "", lessons: [] });

export const emptyCourseForm = {
  title: "",
  slug: "",
  shortDescription: "",
  description: "",
  category: "",
  level: "Beginner",
  instructor: "",
  thumbnail: "",
  price: "0",
  originalPrice: "0",
  duration: "",
  language: "English",
  skills: "",
  prerequisites: "",
  learningOutcomes: "",
  syllabus: [],
  isPublished: false,
  isDemo: false,
};

// Turns a course from the API into the text-based values the form edits.
export function courseToForm(course) {
  return {
    title: course.title,
    slug: course.slug,
    shortDescription: course.shortDescription,
    description: course.description,
    category: course.category,
    level: course.level,
    instructor: course.instructor,
    thumbnail: course.thumbnail ?? "",
    price: String(course.price),
    originalPrice: String(course.originalPrice),
    duration: course.duration,
    language: course.language,
    skills: course.skills.join(", "),
    prerequisites: course.prerequisites.join("\n"),
    learningOutcomes: course.learningOutcomes.join("\n"),
    syllabus: course.syllabus.map((section) => ({
      title: section.title,
      lessons: section.lessons.map((lesson) => ({
        id: lesson.id ?? "",
        title: lesson.title,
        description: lesson.description ?? "",
        duration: lesson.duration ?? "",
        videoUrl: lesson.videoUrl ?? "",
      })),
    })),
    isPublished: course.isPublished,
    isDemo: course.isDemo,
  };
}

const lines = (text) => text.split("\n").map((line) => line.trim()).filter(Boolean);
const commaList = (text) => text.split(",").map((item) => item.trim()).filter(Boolean);

const lengthError = (value, label, min, max) => {
  const length = value.trim().length;
  return length < min || length > max ? `${label} must be ${min} to ${max} characters.` : "";
};

// Mirrors the backend rules for fast feedback. The backend still has the final say.
// Error keys match the form ids, and nested fields use paths like "syllabus.0.lessons.1.title".
export function validateCourseForm(values) {
  const errors = {};
  const set = (key, message) => {
    if (message) errors[key] = message;
  };

  set("title", lengthError(values.title, "Title", 3, 120));

  const slug = values.slug.trim() || slugify(values.title);
  if (!slug || slug.length > 100 || !SLUG_PATTERN.test(slug)) {
    set("slug", "Slug may only contain lowercase letters, numbers and single hyphens.");
  }

  set("shortDescription", lengthError(values.shortDescription, "Short description", 10, 200));
  set("description", lengthError(values.description, "Description", 20, 5000));
  set("category", lengthError(values.category, "Category", 2, 50));
  if (!COURSE_LEVELS.includes(values.level)) set("level", "Select a level.");
  set("instructor", lengthError(values.instructor, "Instructor", 2, 100));

  const thumbnail = values.thumbnail.trim();
  if (thumbnail && (thumbnail.length > 500 || !URL_PATTERN.test(thumbnail))) {
    set("thumbnail", "Thumbnail must be a web address starting with http:// or https://.");
  }

  set("duration", lengthError(values.duration, "Duration", 1, 50));
  if (values.language.trim().length > 30) set("language", "Language must be 30 characters or fewer.");

  const price = values.price.trim() || "0";
  const originalPrice = values.originalPrice.trim() || "0";
  if (!PRICE_PATTERN.test(price) || Number(price) > MAX_PRICE) {
    set("price", `Enter a price from 0 to ${MAX_PRICE}, like 499 or 499.50.`);
  }
  if (!PRICE_PATTERN.test(originalPrice) || Number(originalPrice) > MAX_PRICE) {
    set("originalPrice", `Enter a price from 0 to ${MAX_PRICE}, like 999.`);
  } else if (!errors.price && Number(originalPrice) !== 0 && Number(originalPrice) < Number(price)) {
    set("originalPrice", "Original price cannot be lower than the price.");
  }

  const skills = commaList(values.skills);
  if (skills.length > 20 || skills.some((skill) => skill.length > 40 || !SKILL_PATTERN.test(skill))) {
    set("skills", "Add up to 20 skills, each up to 40 characters, using letters, numbers or + # . - / & ( ).");
  }

  for (const [key, label] of [
    ["prerequisites", "Prerequisites"],
    ["learningOutcomes", "Learning outcomes"],
  ]) {
    const items = lines(values[key]);
    if (items.length > 20 || items.some((item) => item.length > 200)) {
      set(key, `${label}: add up to 20 lines, each up to 200 characters.`);
    }
  }

  if (values.syllabus.length > 50) set("syllabus", "A course can have at most 50 syllabus sections.");

  values.syllabus.forEach((section, i) => {
    set(`syllabus.${i}.title`, lengthError(section.title, "Section title", 2, 150));
    if (section.lessons.length > 100) set(`syllabus.${i}.lessons`, "A section can have at most 100 lessons.");

    section.lessons.forEach((lesson, j) => {
      const path = `syllabus.${i}.lessons.${j}`;
      set(`${path}.title`, lengthError(lesson.title, "Lesson title", 2, 150));
      if (lesson.description.trim().length > 500) set(`${path}.description`, "Description must be 500 characters or fewer.");
      if (lesson.duration.trim().length > 30) set(`${path}.duration`, "Duration must be 30 characters or fewer.");
      const video = lesson.videoUrl.trim();
      if (video && (video.length > 500 || !URL_PATTERN.test(video))) {
        set(`${path}.videoUrl`, "Video link must start with http:// or https://.");
      }
    });
  });

  return errors;
}

// Turns the form values into the request body. Only the 18 allowed fields are ever sent.
export function buildCoursePayload(values) {
  return {
    title: values.title.trim(),
    slug: values.slug.trim() || slugify(values.title),
    shortDescription: values.shortDescription.trim(),
    description: values.description.trim(),
    category: values.category.trim(),
    level: values.level,
    instructor: values.instructor.trim(),
    thumbnail: values.thumbnail.trim(),
    price: Number(values.price.trim() || "0"),
    originalPrice: Number(values.originalPrice.trim() || "0"),
    duration: values.duration.trim(),
    language: values.language.trim() || "English",
    skills: commaList(values.skills),
    prerequisites: lines(values.prerequisites),
    learningOutcomes: lines(values.learningOutcomes),
    syllabus: values.syllabus.map((section) => ({
      title: section.title.trim(),
      lessons: section.lessons.map((lesson) => ({
        ...(lesson.id ? { id: lesson.id } : {}),
        title: lesson.title.trim(),
        description: lesson.description.trim(),
        duration: lesson.duration.trim(),
        videoUrl: lesson.videoUrl.trim(),
      })),
    })),
    isPublished: values.isPublished,
    isDemo: false,
  };
}