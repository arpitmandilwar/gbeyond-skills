import mongoose from "mongoose";
import { ENROLLMENT_STATUSES } from "../utils/enrollmentRules.js";

const enrollmentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student is required."],
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course is required."],
    },
    enrolledAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: { values: ENROLLMENT_STATUSES, message: "Invalid enrollment status." },
      default: "active",
    },
    // Calculated by the server from completedLessons. It is never taken from a request.
    progressPercentage: {
      type: Number,
      default: 0,
      min: [0, "Progress cannot be below 0."],
      max: [100, "Progress cannot be above 100."],
      validate: {
        validator: Number.isInteger,
        message: "Progress must be a whole number.",
      },
    },
    // IDs of the course's lessons that the student has finished. $addToSet keeps it free of duplicates.
    completedLessons: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
    lastAccessedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// One enrollment per student and course. This is the database-level guard against duplicates,
// even if two requests arrive at the same moment.
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });
// "My Learning" lists one student's enrollments, newest first.
enrollmentSchema.index({ student: 1, enrolledAt: -1 });
// Used when counting the records that belong to a course (for the safe-delete check).
enrollmentSchema.index({ course: 1 });

export default mongoose.model("Enrollment", enrollmentSchema);