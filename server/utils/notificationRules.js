// Shared rules for notifications. Nothing here talks to the database.

export const NOTIFICATION_TYPES = [
  // student
  "application_submitted",
  "application_under_review",
  "application_shortlisted",
  "application_rejected",
  "course_completed",
  "certificate_issued",
  // employer
  "company_approved",
  "company_rejected",
  "listing_approved",
  "listing_rejected",
  "new_application",
  // admin
  "company_verification_request",
  "listing_approval_request",
];

export const ENTITY_TYPES = ["job", "internship", "company", "course", "certificate", "application"];

// Only these types are also sent by email (when email is on and the person has not turned it off).
// Confirmations and admin to-do alerts stay in the app only.
export const EMAIL_TYPES = new Set([
  "application_under_review",
  "application_shortlisted",
  "application_rejected",
  "new_application",
  "company_approved",
  "company_rejected",
  "listing_approved",
  "listing_rejected",
  "certificate_issued",
]);

export const TITLE_MAX = 120;
export const MESSAGE_MAX = 500;
export const URL_MAX = 300;
export const DEDUPE_MAX = 200;

// An action URL must be a path inside this app: one leading slash, no scheme, no "//", no backslash,
// no control characters or spaces. "https://evil.test", "//evil.test" and "javascript:alert(1)" are all refused.
export function isSafeActionUrl(value) {
  if (typeof value !== "string" || value === "" || value.length > URL_MAX) return false;
  if (value[0] !== "/" || value[1] === "/" || value[1] === "\\") return false;
  if (/[\s\\\u0000-\u001f]/.test(value)) return false;
  return true;
}

// Cuts long text (such as a rejection reason) so it always fits the schema.
export const clip = (value, max) => {
  const text = typeof value === "string" ? value.trim() : "";
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};