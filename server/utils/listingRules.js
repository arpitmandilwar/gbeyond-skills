import { JOB_STATUSES } from "./jobRules.js";

// Jobs and internships share one workflow. "draft" is new: it is only ever created by employers and
// is never public. Existing records keep their status (pending, approved, rejected, closed) unchanged.
export const LISTING_STATUSES = ["draft", ...JOB_STATUSES];

// What an employer asks for when saving: keep it private as a draft, or send it for admin approval.
export const EMPLOYER_ACTIONS = ["draft", "submit"];

// Fields the employer never sends. The company name and logo come from the employer's own company,
// and the slug (the public address) is generated once.
export const LOCKED_FIELDS = ["slug", "companyName", "companyLogo"];

// The status after an employer saves a listing. null means "not allowed".
//   closed    -> nothing (a closed listing cannot be edited)
//   submit    -> pending (from any other status; an approved listing is taken down and reviewed again)
//   draft     -> draft   (an approved listing cannot go back to draft)
// An employer can never produce "approved" or "rejected". Only admins do.
export function nextStatusForSave(current, action) {
  if (current === "closed") return null;
  if (action === "submit") return "pending";
  if (current === "approved") return null;
  return "draft";
}