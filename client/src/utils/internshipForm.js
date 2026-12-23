export const WORK_MODES = ["Remote", "Hybrid", "On-site"];
export const INTERNSHIP_TYPES = ["Summer", "Winter", "Part-time", "Full-time", "Other"];
export const DURATION_UNITS = ["weeks", "months"];
export const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "AUD", "CAD"];
export const PAID_OPTIONS = ["Paid", "Unpaid"];
const MAX_DURATION = { weeks: 52, months: 12 };

export const emptyInternshipForm = {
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
  duration: "",
  durationUnit: "months",
  paid: "",
  stipendAmount: "",
  stipendCurrency: "INR",
  internshipType: "",
  applicationDeadline: "",
  startDate: "",
  vacancies: "1",
  applicationUrl: "",
  benefits: "",
};

const lines = (text) => text.split("\n").map((line) => line.trim()).filter(Boolean);
const skills = (text) => text.split(/[,\n]/).map((item) => item.trim()).filter(Boolean);
const num = (value) => (value === null || value === undefined ? "" : String(value));

// Turns an internship from the admin API into the text values the form edits.
export function internshipToForm(item) {
  return {
    title: item.title,
    slug: item.slug,
    companyName: item.companyName,
    companyLogo: item.companyLogo ?? "",
    description: item.description,
    responsibilities: (item.responsibilities ?? []).join("\n"),
    requirements: (item.requirements ?? []).join("\n"),
    requiredSkills: (item.requiredSkills ?? []).join(", "),
    location: item.location,
    workMode: item.workMode,
    duration: num(item.duration),
    durationUnit: item.durationUnit,
    paid: item.isPaid ? "Paid" : "Unpaid",
    stipendAmount: num(item.stipendAmount),
    stipendCurrency: item.stipendCurrency || "INR",
    internshipType: item.internshipType,
    applicationDeadline: item.applicationDeadlineDate ?? "",
    startDate: item.startDateValue ?? "",
    vacancies: num(item.vacancies ?? 1),
    applicationUrl: item.applicationUrl ?? "",
    benefits: (item.benefits ?? []).join("\n"),
  };
}

// The request body. Only these fields are ever sent (never status, createdBy or an id).
// An unpaid internship never sends a stipend.
export function buildInternshipPayload(values) {
  const isPaid = values.paid === "Paid";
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
    duration: values.duration.trim(),
    durationUnit: values.durationUnit,
    isPaid,
    stipendAmount: isPaid ? values.stipendAmount.trim() : "",
    stipendCurrency: values.stipendCurrency,
    internshipType: values.internshipType,
    applicationDeadline: values.applicationDeadline,
    startDate: values.startDate,
    vacancies: values.vacancies.trim(),
    applicationUrl: values.applicationUrl.trim(),
    benefits: lines(values.benefits),
  };
}

const URL_PATTERN = /^https?:\/\/[^\s]+$/i;
const isWhole = (text) => /^\d{1,10}$/.test(text.trim());

// Quick checks for fast feedback. The server repeats every rule and has the final say.
export function validateInternshipForm(values) {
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
  if (!values.internshipType) errors.internshipType = "Choose an internship type.";
  if (!values.paid) errors.paid = "Say whether this internship is paid or unpaid.";

  if (values.slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug.trim())) {
    errors.slug = "Use lowercase letters, numbers and single hyphens only.";
  }
  for (const key of ["companyLogo", "applicationUrl"]) {
    if (values[key].trim() && !URL_PATTERN.test(values[key].trim())) {
      errors[key] = "Enter a web address starting with http:// or https://.";
    }
  }

  const limit = MAX_DURATION[values.durationUnit] ?? 52;
  if (!isWhole(values.duration) || Number(values.duration) < 1 || Number(values.duration) > limit) {
    errors.duration = `Enter a whole number from 1 to ${limit} ${values.durationUnit}.`;
  }
  if (values.paid === "Paid" && values.stipendAmount.trim()) {
    if (!isWhole(values.stipendAmount) || Number(values.stipendAmount) < 1) errors.stipendAmount = "Enter a whole number above zero.";
  }
  if (!isWhole(values.vacancies) || Number(values.vacancies) < 1) errors.vacancies = "Enter a whole number of 1 or more.";

  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.applicationDeadline)) errors.applicationDeadline = "Choose the application deadline.";
  if (values.startDate && values.applicationDeadline && values.startDate < values.applicationDeadline) {
    errors.startDate = "The start date cannot be before the application deadline.";
  }

  if (skills(values.requiredSkills).length > 20) errors.requiredSkills = "At most 20 skills are allowed.";
  for (const [key, label] of [["responsibilities", "Responsibilities"], ["requirements", "Requirements"], ["benefits", "Benefits"]]) {
    const list = lines(values[key]);
    if (list.length > 20) errors[key] = `${label}: at most 20 lines are allowed.`;
    else if (list.some((line) => line.length > 300)) errors[key] = `Each line in ${label} must be up to 300 characters.`;
  }
  return errors;
}