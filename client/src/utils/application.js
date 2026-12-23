// Limits and wording shared by the application pages. The server checks the same rules again.
export const COVER_LETTER_MIN = 30;
export const COVER_LETTER_MAX = 3000;
export const RESUME_URL_MAX = 500;

// Shown wherever a student applies or reviews an application. The employer reviews it on GBeyond Skills.
export const SAVED_NOTE =
  "Your application is saved on GBeyond Skills. The employer can review it here, and its status will update on this page. If the company shared its own application link, you can apply there as well.";

const STATUS = {
  submitted: { label: "Submitted", className: "bg-brand-soft text-brand" },
  under_review: { label: "Under review", className: "bg-amber-50 text-amber-800" },
  shortlisted: { label: "Shortlisted", className: "bg-success-soft text-success" },
  rejected: { label: "Rejected", className: "bg-red-50 text-red-700" },
  withdrawn: { label: "Withdrawn", className: "bg-slate-100 text-slate-600" },
};

export const statusInfo = (status) =>
  STATUS[status] ?? { label: String(status ?? "Unknown"), className: "bg-slate-100 text-slate-600" };

// Returns an object of field messages. An empty object means the form is valid.
export function validateApplicationForm({ coverLetter, resumeUrl }) {
  const errors = {};
  const letter = coverLetter.trim();
  if (letter.length === 0) errors.coverLetter = "Write a short cover letter.";
  else if (letter.length < COVER_LETTER_MIN) errors.coverLetter = `Cover letter must be at least ${COVER_LETTER_MIN} characters.`;
  else if (letter.length > COVER_LETTER_MAX) errors.coverLetter = `Cover letter must be at most ${COVER_LETTER_MAX} characters.`;

  const url = resumeUrl.trim();
  if (url) {
    let valid = !/\s/.test(url) && /^https?:\/\//i.test(url);
    if (valid) {
      try {
        valid = ["http:", "https:"].includes(new URL(url).protocol);
      } catch {
        valid = false;
      }
    }
    if (url.length > RESUME_URL_MAX) errors.resumeUrl = `Resume link must be at most ${RESUME_URL_MAX} characters.`;
    else if (!valid) errors.resumeUrl = "Enter a web address starting with http:// or https://.";
  }
  return errors;
}