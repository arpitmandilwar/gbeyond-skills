// Wording and rules shared by the employer application pages. The server checks the same rules again.
export const TYPES = {
  job: { label: "Jobs", singular: "job", plural: "jobs" },
  internship: { label: "Internships", singular: "internship", plural: "internships" },
};

export const STATUS_FILTERS = [
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under review" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "rejected", label: "Rejected" },
  { value: "withdrawn", label: "Withdrawn" },
];

// What each button does. "submitted" is never offered as an action.
export const ACTIONS = {
  under_review: { label: "Mark under review", className: "btn-secondary" },
  shortlisted: { label: "Shortlist", className: "btn-primary" },
  rejected: { label: "Reject", className: "btn-secondary" },
};

// Only the type in the address is trusted, and only if it is one we know.
export const readType = (value) => (value === "internship" ? "internship" : value === "job" ? "job" : null);

// A resume link is only shown as a link when it is a plain web address.
export const isSafeLink = (url) => typeof url === "string" && /^https?:\/\/\S+$/i.test(url);

export const detailPath = (type, id) => `/employer/applications/${type}/${id}`;