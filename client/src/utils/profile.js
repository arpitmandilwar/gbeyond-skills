const PROFILE_FIELDS = [
  { key: "fullName", label: "Full name" },
  { key: "phone", label: "Phone number" },
  { key: "college", label: "College" },
  { key: "degree", label: "Degree" },
  { key: "graduationYear", label: "Graduation year" },
  { key: "skills", label: "Skills" },
];

const isFilled = (value) =>
  Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && String(value).trim() !== "";

// Completion is the share of the six editable profile fields that have a value.
export function getProfileCompletion(user) {
  const missing = PROFILE_FIELDS.filter((field) => !isFilled(user[field.key])).map((field) => field.label);
  const done = PROFILE_FIELDS.length - missing.length;
  return { percent: Math.round((done / PROFILE_FIELDS.length) * 100), missing };
}

export function formatDate(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}