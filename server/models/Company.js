import mongoose from "mongoose";
import { EMAIL_PATTERN, MOBILE_PATTERN } from "../utils/userRules.js";
import {
  COMPANY_NAME_MAX,
  COMPANY_NAME_MIN,
  COMPANY_SIZES,
  DEFAULT_VERIFICATION_STATUS,
  DESCRIPTION_MAX,
  INDUSTRY_MAX,
  LOCATION_MAX,
  LOGO_MAX,
  LOGO_PATTERN,
  VERIFICATION_STATUSES,
  WEBSITE_MAX,
  WEBSITE_PATTERN,
} from "../utils/companyRules.js";

const companySchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, "Company name is required."],
      trim: true,
      minlength: [COMPANY_NAME_MIN, "Company name is too short."],
      maxlength: [COMPANY_NAME_MAX, "Company name is too long."],
    },
    slug: { type: String, required: true, trim: true, lowercase: true },
    
    // The web address of the logo image. There is no upload system, so (like jobs and internships) a link is used.
    logo: {
      type: String,
      trim: true,
      default: "",
      maxlength: [LOGO_MAX, "The logo address is too long."],
      validate: {
        validator: (value) => value === "" || LOGO_PATTERN.test(value),
        message: "Enter a logo address starting with http:// or https://.",
      },
    },
    website: {
      type: String,
      trim: true,
      default: "",
      maxlength: [WEBSITE_MAX, "The website address is too long."],
      validate: {
        validator: (value) => value === "" || WEBSITE_PATTERN.test(value),
        message: "Enter a website address starting with http:// or https://.",
      },
    },
    industry: { type: String, trim: true, default: "", maxlength: [INDUSTRY_MAX, "Industry is too long."] },
    companySize: {
      type: String,
      default: "",
      enum: { values: ["", ...COMPANY_SIZES], message: "Select a valid company size." },
    },
    description: { type: String, trim: true, default: "", maxlength: [DESCRIPTION_MAX, "Description is too long."] },
    location: { type: String, trim: true, default: "", maxlength: [LOCATION_MAX, "Location is too long."] },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      validate: {
        validator: (value) => value === "" || EMAIL_PATTERN.test(value),
        message: "Enter a valid contact email address.",
      },
    },
    contactPhone: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: (value) => value === "" || MOBILE_PATTERN.test(value),
        message: "Enter a valid 10-digit Indian mobile number.",
      },
    },
    
    // Set only by an admin. A new company starts as "pending".
    verificationStatus: {
      type: String,
      enum: { values: VERIFICATION_STATUSES, message: "Invalid verification status." },
      default: DEFAULT_VERIFICATION_STATUS,
    },
    // Why a company was rejected. The employer can read it. Empty unless the status is "rejected".
    verificationReason: { type: String, trim: true, default: "", maxlength: [500, "The reason is too long."] },
    // When the last decision was made and by which admin. Empty for companies that were never reviewed.
    verificationReviewedAt: { type: Date, default: null },
    verificationReviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required."],
      immutable: true, // the owner can never be changed after the company is created
    },
  },
  { timestamps: true }
);

// One company per employer account, enforced by the database.
companySchema.index({ owner: 1 }, { unique: true });
// Stable public address of a company.
companySchema.index({ slug: 1 }, { unique: true });
// Admin screens filter by verification status and list newest first.
companySchema.index({ verificationStatus: 1, createdAt: -1 });
companySchema.index({ companyName: 1 });

export default mongoose.model("Company", companySchema);