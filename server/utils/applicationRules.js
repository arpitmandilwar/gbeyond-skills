export const APPLICATION_STATUSES = ["submitted", "under_review", "shortlisted", "rejected", "withdrawn"];

// A student may withdraw while the application is still alive. Rejected and withdrawn ones are final.
export const WITHDRAWABLE_STATUSES = ["submitted", "under_review", "shortlisted"];
export const canWithdraw = (status) => WITHDRAWABLE_STATUSES.includes(status);

export const COVER_LETTER_MIN = 30;
export const COVER_LETTER_MAX = 3000;
export const RESUME_URL_MAX = 500;

export const DEFAULT_PAGE_SIZE = 8;
export const MAX_PAGE_SIZE = 50;

export const OBJECT_ID = /^[a-f0-9]{24}$/i;