import { APPLICATION_STATUSES } from "./applicationRules.js";

// Statuses an employer may set. "withdrawn" belongs to the student and can never be set by an employer.
export const EMPLOYER_STATUSES = ["submitted", "under_review", "shortlisted", "rejected"];

// Which status an application may move to, from each current status.
// A withdrawn application is final. A rejected one can be reopened (under review) to fix a mistake.
export const EMPLOYER_TRANSITIONS = {
  submitted: ["under_review", "shortlisted", "rejected"],
  under_review: ["shortlisted", "rejected"],
  shortlisted: ["under_review", "rejected"],
  rejected: ["under_review"],
  withdrawn: [],
};

export const canTransition = (from, to) => (EMPLOYER_TRANSITIONS[from] ?? []).includes(to);
export const allowedNextStatuses = (from) => [...(EMPLOYER_TRANSITIONS[from] ?? [])];
export const isLockedStatus = (status) => (EMPLOYER_TRANSITIONS[status] ?? []).length === 0;

export const APPLICATION_TYPES = ["job", "internship"];
export const SORTS = ["newest", "oldest"];
export const SEARCH_MAX = 100;
export const FILTER_STATUSES = APPLICATION_STATUSES; // employers may still FILTER by withdrawn