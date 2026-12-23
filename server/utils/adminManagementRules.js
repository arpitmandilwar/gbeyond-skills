// Rules shared by the admin user and company management APIs.
export const MANAGEABLE_ROLES = ["student", "employer"]; // admins are never listed or changed here
export const USER_STATUSES = ["active", "inactive"];
export const VERIFICATION_REASON_MIN = 5;
export const VERIFICATION_REASON_MAX = 500;
export const SEARCH_MAX = 100;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 50;

// Text typed by an admin is matched literally, never as a regular expression.
export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// An account counts as active unless it was explicitly deactivated, so accounts that were created
// before this field existed keep working without a migration.
export const isActiveUser = (user) => user.isActive !== false;
export const ACTIVE_FILTER = { isActive: { $ne: false } };
export const INACTIVE_FILTER = { isActive: false };