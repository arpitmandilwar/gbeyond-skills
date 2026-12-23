import {
  DEGREES,
  MAX_SKILLS,
  MAX_SKILL_LENGTH,
  MOBILE_PATTERN,
  NAME_PATTERN,
  SKILL_PATTERN,
  getGraduationYearRange,
} from "../utils/userRules.js";

const EDITABLE_FIELDS = ["fullName", "phone", "college", "degree", "graduationYear", "skills"];

// Anything that is not a string becomes "", so objects cannot be smuggled into queries.
const text = (value) => (typeof value === "string" ? value.trim() : "");

function parseGraduationYear(value) {
  if (typeof value === "number") return value;
  const year = text(value);
  return /^\d{4}$/.test(year) ? Number(year) : NaN;
}

// Returns { skills } on success, { error } on failure, or { skills: undefined } when not sent.
function cleanSkills(raw) {
  if (raw === undefined) return { skills: undefined };
  if (!Array.isArray(raw)) return { error: "Skills must be a list." };
  if (raw.length > 100) return { error: `You can add up to ${MAX_SKILLS} skills.` };

  const seen = new Set();
  const skills = [];

  for (const item of raw) {
    if (typeof item !== "string") return { error: "Each skill must be text." };
    const skill = item.trim().replace(/\s+/g, " ");
    if (!skill) continue;
    if (skill.length > MAX_SKILL_LENGTH || !SKILL_PATTERN.test(skill)) {
      return {
        error: `Each skill must be up to ${MAX_SKILL_LENGTH} characters and use letters, numbers or + # . - / & ( ).`,
      };
    }
    const key = skill.toLowerCase();
    if (seen.has(key)) continue; // duplicates are dropped
    seen.add(key);
    skills.push(skill);
  }

  if (skills.length > MAX_SKILLS) return { error: `You can add up to ${MAX_SKILLS} skills.` };
  return { skills };
}

// Returns cleaned values and an object of field errors. No errors means the request is valid.
export function validateProfileUpdate(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { values: {}, errors: { form: "Send the profile as a JSON object." } };
  }

  const errors = {};

  // Email, role, password, ids, timestamps and anything else are refused outright.
  const unexpected = Object.keys(body).filter((key) => !EDITABLE_FIELDS.includes(key));
  if (unexpected.length > 0) {
    errors.form = `Only these fields can be updated: ${EDITABLE_FIELDS.join(", ")}.`;
  }

  const values = {
    fullName: text(body.fullName).replace(/\s+/g, " "),
    phone: text(body.phone),
    college: text(body.college),
    degree: text(body.degree),
    graduationYear: parseGraduationYear(body.graduationYear),
  };

  if (!values.fullName) errors.fullName = "Full name is required.";
  else if (values.fullName.length < 2 || values.fullName.length > 100 || !NAME_PATTERN.test(values.fullName)) {
    errors.fullName = "Enter your full name using letters only.";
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
  const yearGiven = body.graduationYear !== undefined && body.graduationYear !== null && body.graduationYear !== "";
  if (!yearGiven) errors.graduationYear = "Graduation year is required.";
  else if (!Number.isInteger(values.graduationYear) || values.graduationYear < min || values.graduationYear > max) {
    errors.graduationYear = `Enter a graduation year between ${min} and ${max}.`;
  }

  const { skills, error: skillsError } = cleanSkills(body.skills);
  if (skillsError) errors.skills = skillsError;
  else values.skills = skills;

  return { values, errors };
}