export const WORK_MODES = ["Remote", "Hybrid", "On-site"];
export const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Internship", "Contract"];
export const EXPERIENCE_LEVELS = ["Fresher", "Entry-level", "Experienced"];
export const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "AUD", "CAD"];

export const emptyJobForm = {
  title: "",
  slug: "",
  companyName: "",
  companyLogo: "",
  description: "",
  responsibilities: "",
  requirements: "",
  requiredSkills: "",
  location: "",
  workMode: "",
  employmentType: "",
  experienceLevel: "",
  minExperience: "0",
  maxExperience: "",
  salaryMin: "",
  salaryMax: "",
  salaryCurrency: "INR",
  applicationDeadline: "",
  vacancies: "1",
  applicationUrl: "",
  benefits: "",
};

const lines = (text) => text.split("\n").map((line) => line.trim()).filter(Boolean);
const skills = (text) => text.split(/[,\n]/).map((item) => item.trim()).filter(Boolean);
const num = (value) => (value === null || value === undefined ? "" : String(value));

// Turns a job from the admin API into the text values the form edits.
export function jobToForm(job) {
  return {
    title: job.title,
    slug: job.slug,
    companyName: job.companyName,
    companyLogo: job.companyLogo ?? "",
    description: job.description,
    responsibilities: (job.responsibilities ?? []).join("\n"),
    requirements: (job.requirements ?? []).join("\n"),
    requiredSkills: (job.requiredSkills ?? []).join(", "),
    location: job.location,
    workMode: job.workMode,
    employmentType: job.employmentType,
    experienceLevel: job.experienceLevel,
    minExperience: num(job.minExperience ?? 0),
    maxExperience: num(job.maxExperience),
    salaryMin: num(job.salaryMin),
    salaryMax: num(job.salaryMax),
    salaryCurrency: job.salaryCurrency || "INR",
    applicationDeadline: job.applicationDeadlineDate ?? "",
    vacancies: num(job.vacancies ?? 1),
    applicationUrl: job.applicationUrl ?? "",
    benefits: (job.benefits ?? []).join("\n"),
  };
}

// The request body. Only these fields are ever sent (never status, createdBy or an id).
export function buildJobPayload(values) {
  return {
    title: values.title.trim(),
    slug: values.slug.trim(),
    companyName: values.companyName.trim(),
    companyLogo: values.companyLogo.trim(),
    description: values.description.trim(),
    responsibilities: lines(values.responsibilities),
    requirements: lines(values.requirements),
    requiredSkills: skills(values.requiredSkills),
    location: values.location.trim(),
    workMode: values.workMode,
    employmentType: values.employmentType,
    experienceLevel: values.experienceLevel,
    minExperience: values.minExperience.trim(),
    maxExperience: values.maxExperience.trim(),
    salaryMin: values.salaryMin.trim(),
    salaryMax: values.salaryMax.trim(),
    salaryCurrency: values.salaryCurrency,
    applicationDeadline: values.applicationDeadline,
    vacancies: values.vacancies.trim(),
    applicationUrl: values.applicationUrl.trim(),
    benefits: lines(values.benefits),
  };
}

const URL_PATTERN = /^https?:\/\/[^\s]+$/i;
const isNumber = (text, { integer = false } = {}) =>
  (integer ? /^\d{1,10}$/ : /^\d{1,10}(\.\d)?$/).test(text.trim());

// Quick checks for fast feedback. The server repeats every rule and has the final say.
export function validateJobForm(values) {
  const errors = {};
  const need = (key, label, min, max) => {
    const length = values[key].trim().length;
    if (length < min || length > max) errors[key] = `${label} must be ${min} to ${max} characters.`;
  };

  need("title", "Title", 3, 120);
  need("companyName", "Company name", 2, 100);
  need("description", "Description", 20, 5000);
  need("location", "Location", 2, 100);
  if (!values.workMode) errors.workMode = "Choose a work mode.";
  if (!values.employmentType) errors.employmentType = "Choose an employment type.";
  if (!values.experienceLevel) errors.experienceLevel = "Choose an experience level.";

  if (values.slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug.trim())) {
    errors.slug = "Use lowercase letters, numbers and single hyphens only.";
  }
  for (const key of ["companyLogo", "applicationUrl"]) {
    if (values[key].trim() && !URL_PATTERN.test(values[key].trim())) {
      errors[key] = "Enter a web address starting with http:// or https://.";
    }
  }

  if (!isNumber(values.minExperience)) errors.minExperience = "Enter years of experience (for example 0 or 1.5).";
  if (values.maxExperience.trim()) {
    if (!isNumber(values.maxExperience)) errors.maxExperience = "Enter years of experience (for example 3).";
    else if (!errors.minExperience && Number(values.maxExperience) < Number(values.minExperience)) {
      errors.maxExperience = "Maximum experience cannot be lower than minimum experience.";
    }
  }

  if (values.salaryMin.trim() && !isNumber(values.salaryMin, { integer: true })) errors.salaryMin = "Enter a whole number.";
  if (values.salaryMax.trim() && !isNumber(values.salaryMax, { integer: true })) errors.salaryMax = "Enter a whole number.";
  if (!errors.salaryMin && !errors.salaryMax && values.salaryMin.trim() && values.salaryMax.trim()) {
    if (Number(values.salaryMax) < Number(values.salaryMin)) errors.salaryMax = "Maximum salary cannot be lower than minimum salary.";
  }

  if (!isNumber(values.vacancies, { integer: true }) || Number(values.vacancies) < 1) {
    errors.vacancies = "Enter a whole number of 1 or more.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.applicationDeadline)) errors.applicationDeadline = "Choose the application deadline.";

  const skillList = skills(values.requiredSkills);
  if (skillList.length > 20) errors.requiredSkills = "At most 20 skills are allowed.";
  for (const [key, label] of [["responsibilities", "Responsibilities"], ["requirements", "Requirements"], ["benefits", "Benefits"]]) {
    const list = lines(values[key]);
    if (list.length > 20) errors[key] = `${label}: at most 20 lines are allowed.`;
    else if (list.some((line) => line.length > 300)) errors[key] = `Each line in ${label} must be up to 300 characters.`;
  }
  return errors;
}