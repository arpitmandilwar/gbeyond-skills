// Wording and rules shared by the admin user and company pages. The server checks the same rules again.
export const REASON_MIN = 5;
export const REASON_MAX = 500;

export const ROLE_LABEL = { student: "Student", employer: "Employer" };

export const USER_STATUS_INFO = {
  active: { label: "Active", className: "bg-success-soft text-success" },
  inactive: { label: "Inactive", className: "bg-slate-100 text-slate-600" },
};

export const ROLE_FILTERS = [
  { value: "student", label: "Students" },
  { value: "employer", label: "Employers" },
];

export const USER_STATUS_FILTERS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export const VERIFICATION_FILTERS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

// Returns an error message, or "" when the reason is fine.
export function validateReason(text) {
  const reason = String(text ?? "").trim();
  if (reason.length < REASON_MIN) return `Give a reason of at least ${REASON_MIN} characters.`;
  if (reason.length > REASON_MAX) return `The reason must be at most ${REASON_MAX} characters.`;
  return "";
}