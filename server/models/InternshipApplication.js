import mongoose from "mongoose";
import {
  APPLICATION_STATUSES,
  COVER_LETTER_MAX,
  COVER_LETTER_MIN,
  RESUME_URL_MAX,
} from "../utils/applicationRules.js";

const URL_PATTERN = /^https?:\/\/[^\s]+$/i;

const internshipApplicationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student is required."],
    },
    internship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Internship",
      required: [true, "Internship is required."],
    },
    coverLetter: {
      type: String,
      required: [true, "Cover letter is required."],
      trim: true,
      minlength: [COVER_LETTER_MIN, `Cover letter must be at least ${COVER_LETTER_MIN} characters.`],
      maxlength: [COVER_LETTER_MAX, `Cover letter must be at most ${COVER_LETTER_MAX} characters.`],
    },
    // Optional link to a resume the student keeps elsewhere. There is no file upload in the project yet.
    resumeUrl: {
      type: String,
      trim: true,
      default: "",
      maxlength: [RESUME_URL_MAX, `The resume link must be at most ${RESUME_URL_MAX} characters.`],
      validate: {
        validator: (value) => value === "" || URL_PATTERN.test(value),
        message: "Enter a web address starting with http:// or https://.",
      },
    },
    status: {
      type: String,
      enum: { values: APPLICATION_STATUSES, message: "Invalid application status." },
      default: "submitted",
    },
    appliedAt: { type: Date, default: Date.now },
    withdrawnAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// One application per student and internship. This is the database-level guard against duplicates,
// even when two requests arrive at the same moment.
internshipApplicationSchema.index({ student: 1, internship: 1 }, { unique: true });
// "My Applications" lists one student's applications, newest first.
internshipApplicationSchema.index({ student: 1, appliedAt: -1, _id: -1 });
// Used to check whether an internship has applications before it is deleted.
internshipApplicationSchema.index({ internship: 1 });

export default mongoose.model("InternshipApplication", internshipApplicationSchema);