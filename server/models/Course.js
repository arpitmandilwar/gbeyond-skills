import mongoose from "mongoose";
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

const URL_PATTERN = /^https?:\/\/[^\s]+$/i;
const urlOrEmpty = (value) => value === "" || URL_PATTERN.test(value);

// Validates a list of short strings: a maximum number of items, each with a maximum length.
const stringList = (label, maxLength) => ({
  type: [String],
  default: [],
  validate: [
    {
      validator: (list) => list.length <= MAX_LIST_ITEMS,
      message: `A course can have at most ${MAX_LIST_ITEMS} ${label}.`,
    },
    {
      validator: (list) => list.every((item) => item.trim().length > 0 && item.length <= maxLength),
      message: `Each of the ${label} must be 1 to ${maxLength} characters.`,
    },
  ],
});

const lessonSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Lesson title is required."],
      trim: true,
      minlength: [2, "Lesson title is too short."],
      maxlength: [150, "Lesson title is too long."],
    },
    description: { type: String, default: "", trim: true, maxlength: [500, "Lesson description is too long."] },
    duration: { type: String, default: "", trim: true, maxlength: [30, "Lesson duration is too long."] },
    // Optional link only. No video hosting or streaming is built into the platform.
    videoUrl: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Video URL is too long."],
      validate: { validator: urlOrEmpty, message: "Video URL must start with http:// or https://." },
    },
  },
  { _id: true }
);

const sectionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Section title is required."],
      trim: true,
      minlength: [2, "Section title is too short."],
      maxlength: [150, "Section title is too long."],
    },
    lessons: {
      type: [lessonSchema],
      default: [],
      validate: {
        validator: (lessons) => lessons.length <= MAX_LESSONS_PER_SECTION,
        message: `A section can have at most ${MAX_LESSONS_PER_SECTION} lessons.`,
      },
    },
  },
  { _id: false }
);

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Course title is required."],
      trim: true,
      minlength: [3, "Course title is too short."],
      maxlength: [120, "Course title is too long."],
    },
    slug: {
      type: String,
      required: [true, "Course slug is required."],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [MAX_SLUG_LENGTH, "Course slug is too long."],
      match: [SLUG_PATTERN, "Slug may only contain lowercase letters, numbers and single hyphens."],
    },
    shortDescription: {
      type: String,
      required: [true, "Short description is required."],
      trim: true,
      minlength: [10, "Short description is too short."],
      maxlength: [200, "Short description must be 200 characters or fewer."],
    },
    description: {
      type: String,
      required: [true, "Course description is required."],
      trim: true,
      minlength: [20, "Course description is too short."],
      maxlength: [5000, "Course description is too long."],
    },
    category: {
      type: String,
      required: [true, "Category is required."],
      trim: true,
      maxlength: [50, "Category is too long."],
    },
    level: {
      type: String,
      required: [true, "Level is required."],
      enum: { values: COURSE_LEVELS, message: "Level must be Beginner, Intermediate or Advanced." },
    },
    instructor: {
      type: String,
      required: [true, "Instructor is required."],
      trim: true,
      minlength: [2, "Instructor name is too short."],
      maxlength: [100, "Instructor name is too long."],
    },
    thumbnail: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Thumbnail URL is too long."],
      validate: { validator: urlOrEmpty, message: "Thumbnail must be an http:// or https:// URL." },
    },
    // Prices are in Indian rupees. 0 means free.
    price: {
      type: Number,
      default: 0,
      min: [0, "Price cannot be negative."],
      max: [MAX_PRICE, "Price is too high."],
      validate: { validator: Number.isFinite, message: "Price must be a number." },
    },
    // The price before a discount. 0 means there is no original price to show.
    originalPrice: {
      type: Number,
      default: 0,
      min: [0, "Original price cannot be negative."],
      max: [MAX_PRICE, "Original price is too high."],
      validate: {
        validator(value) {
          return Number.isFinite(value) && (value === 0 || value >= this.price);
        },
        message: "Original price cannot be lower than the price.",
      },
    },
    duration: {
      type: String,
      required: [true, "Duration is required."],
      trim: true,
      maxlength: [50, "Duration is too long."],
    },
    language: { type: String, default: "English", trim: true, maxlength: [30, "Language is too long."] },
    skills: stringList("skills", MAX_SKILL_LENGTH),
    prerequisites: stringList("prerequisites", MAX_TEXT_ITEM_LENGTH),
    learningOutcomes: stringList("learning outcomes", MAX_TEXT_ITEM_LENGTH),
    syllabus: {
      type: [sectionSchema],
      default: [],
      validate: {
        validator: (sections) => sections.length <= MAX_SECTIONS,
        message: `A course can have at most ${MAX_SECTIONS} syllabus sections.`,
      },
    },
    // New courses stay hidden until they are published on purpose.
    isPublished: { type: Boolean, default: false },
    // Marks sample content that exists only to demonstrate the platform.
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

// The public listing filters on isPublished plus an optional category and level, in creation order.
courseSchema.index({ isPublished: 1, category: 1, level: 1, createdAt: 1 });

export default mongoose.model("Course", courseSchema);