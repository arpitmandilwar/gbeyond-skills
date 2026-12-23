import mongoose from "mongoose";
import {
  DURATION_UNITS,
  INTERNSHIP_STATUSES,
  INTERNSHIP_TYPES,
  MAX_DURATION,
  MAX_LIST_ITEMS,
  MAX_STIPEND,
  MAX_VACANCIES,
  STIPEND_CURRENCIES,
  WORK_MODES,
  toDateString,
  toDurationWeeks,
} from "../utils/internshipRules.js";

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

const internshipSchema = new mongoose.Schema(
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
    duration: {
      type: Number,
      required: [true, "Duration is required."],
      min: [1, "Duration must be at least 1."],
      validate: { validator: Number.isInteger, message: "Duration must be a whole number." },
    },
    durationUnit: {
      type: String,
      required: [true, "Duration unit is required."],
      enum: { values: DURATION_UNITS, message: "Duration unit must be weeks or months." },
    },
    // Calculated from duration and durationUnit. It is what the duration filter searches.
    durationWeeks: { type: Number, default: 1, min: 1 },
    // Monthly stipend. Only a paid internship can have one, and the amount is optional.
    stipendAmount: { type: Number, default: null, min: [1, "The stipend must be above zero."], max: MAX_STIPEND },
    stipendCurrency: {
      type: String,
      default: "INR",
      uppercase: true,
      enum: { values: STIPEND_CURRENCIES, message: "Unsupported currency." },
    },
    isPaid: { type: Boolean, required: [true, "Say whether the internship is paid or unpaid."] },
    internshipType: {
      type: String,
      required: [true, "Internship type is required."],
      enum: { values: INTERNSHIP_TYPES, message: "Invalid internship type." },
    },
    applicationDeadline: {
      type: Date,
      required: [true, "Application deadline is required."],
      validate: {
        // A new listing needs a future deadline. Older listings may be edited after they expire.
        validator(value) {
          return value instanceof Date && !Number.isNaN(value.getTime()) && (!this.isNew || value.getTime() > Date.now());
        },
        message: "The application deadline must be a valid date in the future.",
      },
    },
    startDate: { type: Date, default: null },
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
      enum: { values: INTERNSHIP_STATUSES, message: "Invalid internship status." },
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

internshipSchema.pre("validate", function checkRules() {
  if (DURATION_UNITS.includes(this.durationUnit) && Number.isInteger(this.duration)) {
    if (this.duration > MAX_DURATION[this.durationUnit]) {
      this.invalidate("duration", `Duration cannot be more than ${MAX_DURATION[this.durationUnit]} ${this.durationUnit}.`);
    }
    this.durationWeeks = toDurationWeeks(this.duration, this.durationUnit);
  }
  if (this.isPaid === false && this.stipendAmount != null) {
    this.invalidate("stipendAmount", "An unpaid internship cannot have a stipend amount.");
  }
  if (this.startDate && this.applicationDeadline && toDateString(this.startDate) < toDateString(this.applicationDeadline)) {
    this.invalidate("startDate", "The start date cannot be before the application deadline.");
  }
  if (this.isPublished && this.status !== "approved") {
    this.invalidate("isPublished", "Only an approved internship can be published.");
  }
});

internshipSchema.index({ slug: 1 }, { unique: true });
// The public listing: approved + published + not expired, newest first.
internshipSchema.index({ status: 1, isPublished: 1, applicationDeadline: 1, createdAt: -1 });
internshipSchema.index({ status: 1, createdAt: -1 });
internshipSchema.index({ isPaid: 1, durationWeeks: 1 });
internshipSchema.index({ createdAt: -1 });
internshipSchema.index({ createdBy: 1 });

export default mongoose.model("Internship", internshipSchema);