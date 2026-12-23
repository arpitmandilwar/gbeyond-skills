import { isValidIndianMobile } from "./validators.js";

export const MAX_SKILLS = 20;
export const MAX_SKILL_LENGTH = 40;

const NAME_PATTERN = /^[\p{L}][\p{L}\s.'-]*$/u;
const SKILL_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N}\s+#.\-/&()]*$/u;

// "React, Node.js ,react" becomes ["React", "Node.js"]
export function parseSkills(text) {
  const seen = new Set();
  const skills = [];
  for (const part of text.split(",")) {
    const skill = part.trim().replace(/\s+/g, " ");
    if (!skill) continue;
    const key = skill.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    skills.push(skill);
  }
  return skills;
}

function validateSkills(text) {
  const skills = parseSkills(text);
  if (skills.length > MAX_SKILLS) return `You can add up to ${MAX_SKILLS} skills.`;
  if (skills.some((skill) => skill.length > MAX_SKILL_LENGTH || !SKILL_PATTERN.test(skill))) {
    return `Each skill must be up to ${MAX_SKILL_LENGTH} characters and use letters, numbers or + # . - / & ( ).`;
  }
  return "";
}

function validateYear(value) {
  const year = value.trim();
  const currentYear = new Date().getFullYear();
  const min = currentYear - 10;
  const max = currentYear + 6;
  if (!year) return "Graduation year is required.";
  if (!/^\d{4}$/.test(year)) return "Enter a 4-digit year, for example 2027.";
  if (Number(year) < min || Number(year) > max) return `Enter a year between ${min} and ${max}.`;
  return "";
}

// Keys are in form order, so the first error is the first invalid field.
export function validateProfile(values) {
  const fullName = values.fullName.trim();
  const phone = values.phone.trim();

  let fullNameError = "";
  if (!fullName) fullNameError = "Full name is required.";
  else if (fullName.length < 2 || !NAME_PATTERN.test(fullName)) {
    fullNameError = "Enter your full name using letters only.";
  }

  let phoneError = "";
  if (!phone) phoneError = "Mobile number is required.";
  else if (!isValidIndianMobile(phone)) {
    phoneError = "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9.";
  }

  const errors = {
    fullName: fullNameError,
    phone: phoneError,
    college: values.college.trim().length >= 2 ? "" : "College or university name is required.",
    degree: values.degree ? "" : "Select your degree.",
    graduationYear: validateYear(values.graduationYear),
    skills: validateSkills(values.skills),
  };

  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}