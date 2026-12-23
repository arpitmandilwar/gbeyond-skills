import mongoose from "mongoose";
import {
  CERTIFICATE_ID_PATTERN,
  CERTIFICATE_STATUSES,
  REVOKE_REASON_MAX,
  generateCertificateId,
} from "../utils/certificateRules.js";

const certificateSchema = new mongoose.Schema(
  {
    // Public, unpredictable identifier that is printed on the PDF and used for verification.
    certificateId: {
      type: String,
      required: [true, "Certificate ID is required."],
      immutable: true,
      default: generateCertificateId,
      match: [CERTIFICATE_ID_PATTERN, "Invalid certificate ID."],
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student is required."],
      immutable: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course is required."],
      immutable: true,
    },
    // Snapshots: the certificate keeps saying what was true when it was issued,
    // even if the student renames their account or the course is renamed later.
    studentName: {
      type: String,
      required: [true, "Student name is required."],
      trim: true,
      maxlength: [120, "Student name is too long."],
      immutable: true,
    },
    courseTitle: {
      type: String,
      required: [true, "Course title is required."],
      trim: true,
      maxlength: [200, "Course title is too long."],
      immutable: true,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
    // Calculated by the server at issue time. A certificate exists only for a 100% completion.
    completionPercentage: {
      type: Number,
      required: true,
      immutable: true,
      validate: {
        validator: (value) => value === 100,
        message: "A certificate can only be issued for a fully completed course.",
      },
    },
    status: {
      type: String,
      enum: { values: CERTIFICATE_STATUSES, message: "Invalid certificate status." },
      default: "issued",
    },
    // Filled in only when an admin revokes the certificate.
    revokedAt: { type: Date, default: null },
    revokedReason: { type: String, trim: true, maxlength: REVOKE_REASON_MAX, default: "" },
    revokedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

// The public ID is unique.
certificateSchema.index({ certificateId: 1 }, { unique: true });
// One certificate per student and course. This is the database-level guard against duplicates,
// even if two requests arrive at the same moment.
certificateSchema.index({ student: 1, course: 1 }, { unique: true });
// "My Certificates": one student's certificates, newest first.
certificateSchema.index({ student: 1, issuedAt: -1 });
// Admin overview: filter by status, newest first.
certificateSchema.index({ status: 1, issuedAt: -1 });
certificateSchema.index({ issuedAt: -1 });

export default mongoose.model("Certificate", certificateSchema);