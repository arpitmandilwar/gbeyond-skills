import mongoose from "mongoose";
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_STATUSES,
  MAX_EXPERIENCE,
  MAX_LIST_ITEMS,
  MAX_SALARY,
  MAX_VACANCIES,
  SALARY_CURRENCIES,
  WORK_MODES,
} from "../utils/jobRules.js";
import { LISTING_STATUSES } from "../utils/listingRules.js";

const URL_PATTERN = /^https?:\/\/[^\s]+$/i;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const urlField = {
  type: String,
  trim: true,
  maxlength: [500, "The web address is too long."],
  default: "",
  validate: {
    validator: (value) => value === "" || URL_PATTERN.test(value),
    message: "Enter a web address starting with http:// or https://.",
  },
};

const listField = {
  type: [{ type: String, trim: true, maxlength: 300 }],
  default: [],
  validate: { validator: (list) => list.length <= MAX_LIST_ITEMS, message: `At most ${MAX_LIST_ITEMS} items are allowed.` },
};

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required."],
      trim: true,
      minlength: [3, "Title must be at least 3 characters."],
      maxlength: [120, "Title must be at most 120 characters."],
    },
    slug: {
      type: String,
      required: [true, "Slug is required."],
      lowercase: true,
      trim: true,
      maxlength: [100, "Slug must be at most 100 characters."],
      match: [SLUG_PATTERN, "Slug may use lowercase letters, numbers and hyphens only."],
    },
    companyName: {
      type: String,
      required: [true, "Company name is required."],
      trim: true,
      minlength: [2, "Company name must be at least 2 characters."],
      maxlength: [100, "Company name must be at most 100 characters."],
    },
    companyLogo: urlField,
    description: {
      type: String,
      required: [true, "Description is required."],
      trim: true,
      minlength: [20, "Description must be at least 20 characters."],
      maxlength: [5000, "Description must be at most 5000 characters."],
    },
    responsibilities: listField,
    requirements: listField,
    requiredSkills: {
      type: [{ type: String, trim: true, maxlength: 40 }],
      default: [],
      validate: { validator: (list) => list.length <= MAX_LIST_ITEMS, message: `At most ${MAX_LIST_ITEMS} skills are allowed.` },
    },
    location: {
      type: String,
      required: [true, "Location is required."],
      trim: true,
      minlength: [2, "Location must be at least 2 characters."],
      maxlength: [100, "Location must be at most 100 characters."],
    },
    workMode: {
      type: String,
      required: [true, "Work mode is required."],
      enum: { values: WORK_MODES, message: "Invalid work mode." },
    },
    employmentType: {
      type: String,
      required: [true, "Employment type is required."],
      enum: { values: EMPLOYMENT_TYPES, message: "Invalid employment type." },
    },
    experienceLevel: {
      type: String,
      required: [true, "Experience level is required."],
      enum: { values: EXPERIENCE_LEVELS, message: "Invalid experience level." },
    },
    // Years of experience. maxExperience is optional (null = no upper limit).
    minExperience: {
      type: Number,
      default: 0,
      min: [0, "Minimum experience cannot be negative."],
      max: [MAX_EXPERIENCE, `Minimum experience cannot be above ${MAX_EXPERIENCE}.`],
    },
    maxExperience: {
      type: Number,
      default: null,
      min: [0, "Maximum experience cannot be negative."],
      max: [MAX_EXPERIENCE, `Maximum experience cannot be above ${MAX_EXPERIENCE}.`],
    },
    salaryMin: { type: Number, default: null, min: [0, "Salary cannot be negative."], max: MAX_SALARY },
    salaryMax: { type: Number, default: null, min: [0, "Salary cannot be negative."], max: MAX_SALARY },
    salaryCurrency: {
      type: String,
      default: "INR",
      uppercase: true,
      enum: { values: SALARY_CURRENCIES, message: "Unsupported currency." },
    },
    applicationDeadline: {
      type: Date,
      required: [true, "Application deadline is required."],
      validate: {
        // A new job must have a deadline in the future. Older jobs may be edited after they expire.
        validator(value) {
          return value instanceof Date && !Number.isNaN(value.getTime()) && (!this.isNew || value.getTime() > Date.now());
        },
        message: "The application deadline must be a valid date in the future.",
      },
    },
    vacancies: {
      type: Number,
      default: 1,
      min: [1, "There must be at least 1 vacancy."],
      max: [MAX_VACANCIES, `Vacancies cannot be above ${MAX_VACANCIES}.`],
      validate: { validator: Number.isInteger, message: "Vacancies must be a whole number." },
    },
    applicationUrl: urlField,
    benefits: listField,

    // Moderation. These fields are for admins only and are never sent to the public.
    status: {
      type: String,
      enum: { values: LISTING_STATUSES, message: "Invalid job status." },
      default: "pending",
    },
    isPublished: { type: Boolean, default: false },
    moderationNote: { type: String, trim: true, maxlength: 500, default: "" },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Creator is required."],
      immutable: true,
    },
  },
  { timestamps: true }
);

jobSchema.pre("validate", function checkRanges() {
  if (this.salaryMin != null && this.salaryMax != null && this.salaryMax < this.salaryMin) {
    this.invalidate("salaryMax", "Maximum salary cannot be lower than minimum salary.");
  }
  if (this.maxExperience != null && this.maxExperience < this.minExperience) {
    this.invalidate("maxExperience", "Maximum experience cannot be lower than minimum experience.");
  }
  if (this.isPublished && this.status !== "approved") {
    this.invalidate("isPublished", "Only an approved job can be published.");
  }
});

// Unique public address of the job.
jobSchema.index({ slug: 1 }, { unique: true });
// The public listing: approved + published + not expired, newest first.
jobSchema.index({ status: 1, isPublished: 1, applicationDeadline: 1, createdAt: -1 });
// Admin listing filtered by status, newest first.
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ createdAt: -1 });
jobSchema.index({ createdBy: 1 });

export default mongoose.model("Job", jobSchema);