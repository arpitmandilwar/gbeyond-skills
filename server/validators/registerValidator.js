import {
  DEGREES,
  EMAIL_PATTERN,
  MOBILE_PATTERN,
  NAME_PATTERN,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  getGraduationYearRange,
} from "../utils/userRules.js";

// Anything that is not a string (for example an object sent to try a NoSQL injection) becomes "".
const text = (value) => (typeof value === "string" ? value.trim() : "");

function parseGraduationYear(value) {
  if (typeof value === "number") return value;
  const year = text(value);
  return /^\d{4}$/.test(year) ? Number(year) : NaN;
}

// Returns cleaned values and an object of field errors. No errors means the request is valid.
// Only these fields are ever read from the request, so a role or any extra field is ignored.
export function validateRegistration(body) {
  const input = body && typeof body === "object" ? body : {};

  const values = {
    fullName: text(input.fullName).replace(/\s+/g, " "),
    email: text(input.email).toLowerCase(),
    phone: text(input.phone),
    college: text(input.college),
    degree: text(input.degree),
    graduationYear: parseGraduationYear(input.graduationYear),
    // Passwords are not trimmed. Spaces are allowed.
    password: typeof input.password === "string" ? input.password : "",
    confirmPassword: typeof input.confirmPassword === "string" ? input.confirmPassword : "",
  };

  const errors = {};

  if (!values.fullName) errors.fullName = "Full name is required.";
  else if (values.fullName.length < 2 || values.fullName.length > 100 || !NAME_PATTERN.test(values.fullName)) {
    errors.fullName = "Enter your full name using letters only.";
  }

  if (!values.email) errors.email = "Email address is required.";
  else if (values.email.length > 254 || !EMAIL_PATTERN.test(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.phone) errors.phone = "Mobile number is required.";
  else if (!MOBILE_PATTERN.test(values.phone)) {
    errors.phone = "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9.";
  }

  if (!values.college) errors.college = "College or university name is required.";
  else if (values.college.length < 2 || values.college.length > 150) {
    errors.college = "College or university name must be between 2 and 150 characters.";
  }

  if (!values.degree) errors.degree = "Degree is required.";
  else if (!DEGREES.includes(values.degree)) errors.degree = "Select a valid degree.";

  const { min, max } = getGraduationYearRange();
  const yearGiven = input.graduationYear !== undefined && input.graduationYear !== null && input.graduationYear !== "";
  if (!yearGiven) errors.graduationYear = "Graduation year is required.";
  else if (!Number.isInteger(values.graduationYear) || values.graduationYear < min || values.graduationYear > max) {
    errors.graduationYear = `Enter a graduation year between ${min} and ${max}.`;
  }

  if (!values.password) errors.password = "Password is required.";
  else if (values.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  } else if (values.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`;
  } else if (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
    errors.password = "Password must include at least one letter and one number.";
  }

  if (!values.confirmPassword) errors.confirmPassword = "Please confirm your password.";
  else if (values.confirmPassword !== values.password) errors.confirmPassword = "Passwords do not match.";

  return { values, errors };
}