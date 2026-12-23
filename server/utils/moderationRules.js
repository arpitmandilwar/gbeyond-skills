import { STATUS_TRANSITIONS } from "./jobRules.js";

// What an admin can do to a submitted job or internship. Each action leads to one status.
export const MODERATION_ACTIONS = ["approve", "reject", "close"];
export const ACTION_STATUS = { approve: "approved", reject: "rejected", close: "closed" };

export const REASON_MIN = 5;
export const REASON_MAX = 500;

export const APPLICATION_TYPES = ["job", "internship"];
export const APPLICATION_SORTS = ["newest", "oldest"];

export const SEARCH_MAX = 100;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 50;

// The "all types" list merges two collections, so it only reads this many rows from each.
// Narrow the search or pick a type to go deeper.
export const MAX_MERGE_WINDOW = 1000;

// The same transition table that the older status endpoint uses, so both always agree:
// pending -> approved | rejected, approved -> closed | rejected, rejected -> pending | approved, closed -> approved.
export const canModerate = (from, to) => (STATUS_TRANSITIONS[from] ?? []).includes(to);