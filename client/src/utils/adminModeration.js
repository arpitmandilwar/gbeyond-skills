import { REASON_MAX } from "./adminManagement.js";

export { REASON_MAX, validateReason } from "./adminManagement.js";

// One description of a job and of an internship, so the admin list and details work for both.
export const MODERATION_KINDS = {
  job: {
    noun: "job",
    Noun: "Job",
    plural: "jobs",
    heading: "Jobs",
    subtitle: "Review jobs that employers submit. Only approved and published jobs are public.",
    listPath: "/admin/jobs",
    detailPath: (id) => `/admin/moderation/jobs/${id}`,
  },
  internship: {
    noun: "internship",
    Noun: "Internship",
    plural: "internships",
    heading: "Internships",
    subtitle: "Review internships that employers submit. Only approved and published internships are public.",
    listPath: "/admin/internships",
    detailPath: (id) => `/admin/moderation/internships/${id}`,
  },
};

export const readKind = (value) => (value === "internship" ? "internship" : value === "job" ? "job" : null);

export const LISTING_STATUS_FILTERS = [
  { value: "pending", label: "Pending approval" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "closed", label: "Closed" },
];

export const PUBLISHED_FILTERS = [
  { value: "true", label: "Published" },
  { value: "false", label: "Not published" },
];

// What an admin may do next, from each status. The server checks the same table again.
export const ACTIONS = {
  approve: { label: "Approve", title: "Approve and publish", confirm: "Approve and publish", className: "btn-primary" },
  reject: { label: "Reject", title: "Reject", confirm: "Reject", className: "btn-secondary" },
  close: { label: "Close", title: "Close", confirm: "Close", className: "btn-secondary" },
};
const NEXT = { pending: ["approve", "reject"], approved: ["reject", "close"], rejected: ["approve"], closed: ["approve"] };
export const actionsFor = (status) => [...(NEXT[status] ?? [])];

// A reason for closing is optional, but it may not be too long.
export function validateOptionalReason(text) {
  return String(text ?? "").trim().length > REASON_MAX ? `The reason must be at most ${REASON_MAX} characters.` : "";
}

export const APPLICATION_TYPE_FILTERS = [
  { value: "job", label: "Jobs" },
  { value: "internship", label: "Internships" },
];
export const APPLICATION_SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];
export const applicationDetailPath = (type, id) => `/admin/applications/${type}/${id}`;