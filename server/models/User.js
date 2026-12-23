import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import {
  BCRYPT_SALT_ROUNDS,
  DEGREES,
  EMAIL_PATTERN,
  MAX_SKILLS,
  MAX_SKILL_LENGTH,
  MOBILE_PATTERN,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  getGraduationYearRange,
} from "../utils/userRules.js";

// Only "student" can be created through public registration.
// The other roles exist for later milestones and are never set from request data.
export const USER_ROLES = ["student", "employer", "admin"];

// Student details are required for students. Admin accounts are created by a script and
// only need a name, an email and a password.
function requiredForStudent() {
  return this.role === "student";
}

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required."],
      trim: true,
      minlength: [2, "Full name is too short."],
      maxlength: [100, "Full name is too long."],
    },
    email: {
      type: String,
      required: [true, "Email address is required."],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, "Email address is too long."],
      match: [EMAIL_PATTERN, "Enter a valid email address."],
    },
    phone: {
      type: String,
      required: [requiredForStudent, "Mobile number is required."],
      trim: true,
      match: [MOBILE_PATTERN, "Enter a valid 10-digit Indian mobile number."],
    },
    college: {
      type: String,
      required: [requiredForStudent, "College or university name is required."],
      trim: true,
      minlength: [2, "College name is too short."],
      maxlength: [150, "College name is too long."],
    },
    degree: {
      type: String,
      required: [requiredForStudent, "Degree is required."],
      enum: { values: DEGREES, message: "Select a valid degree." },
    },
    graduationYear: {
      type: Number,
      required: [requiredForStudent, "Graduation year is required."],
      validate: {
        validator: (year) => {
          const { min, max } = getGraduationYearRange();
          return Number.isInteger(year) && year >= min && year <= max;
        },
        message: "Enter a valid graduation year.",
      },
    },
    skills: {
      type: [String],
      default: [],
      validate: [
        {
          validator: (list) => list.length <= MAX_SKILLS,
          message: `You can add up to ${MAX_SKILLS} skills.`,
        },
        {
          validator: (list) => list.every((skill) => skill.length >= 1 && skill.length <= MAX_SKILL_LENGTH),
          message: `Each skill must be 1 to ${MAX_SKILL_LENGTH} characters.`,
        },
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required."],
      minlength: PASSWORD_MIN_LENGTH,
      maxlength: PASSWORD_MAX_LENGTH,
      select: false, // never loaded in queries unless explicitly requested
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: "student",
    },
    // An admin can deactivate an account. Missing means active, so existing users keep working.
    isActive: { type: Boolean, default: true },
    deactivatedAt: { type: Date, default: null },
    deactivatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  {
    timestamps: true,
    toJSON: {
      // Safety net: even if a user document is serialised, the hash never leaves the server.
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.password;
        return ret;
      },
    },
  }
);

// Hash the password exactly once: only when it was set or changed.
// Validation (including the length rules) runs on the plain text before this hook.
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, BCRYPT_SALT_ROUNDS);
});

export default mongoose.model("User", userSchema);