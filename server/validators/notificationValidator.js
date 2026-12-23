export const OBJECT_ID = /^[a-f0-9]{24}$/i;
export const isValidId = (value) => typeof value === "string" && OBJECT_ID.test(value);

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

// page, limit and unread ("true" or "false"). Anything odd is a 400, never a crash.
export function parseNotificationQuery(query) {
  const errors = {};
  const one = (value) => (typeof value === "string" ? value.trim() : value === undefined ? "" : null);

  const page = one(query.page) === "" ? 1 : Number(one(query.page));
  const limit = one(query.limit) === "" ? DEFAULT_LIMIT : Number(one(query.limit));
  if (!Number.isInteger(page) || page < 1 || page > 100000) errors.page = "Page must be a whole number of 1 or more.";
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) errors.limit = `Limit must be a whole number from 1 to ${MAX_LIMIT}.`;

  const unread = one(query.unread);
  if (unread === null || (unread !== "" && unread !== "true" && unread !== "false")) {
    errors.unread = 'Unread must be "true" or "false".';
  }
  return { values: { page, limit, unread: unread || "" }, errors };
}

// The only setting is emailNotifications, and it must be a real boolean.
export function parsePreferencesBody(body) {
  const errors = {};
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { values: null, errors: { form: "Send the settings as a JSON object." } };
  }
  const unknown = Object.keys(body).filter((key) => key !== "emailNotifications");
  if (unknown.length > 0) errors.form = `These settings do not exist: ${unknown.join(", ")}.`;
  if (typeof body.emailNotifications !== "boolean") errors.emailNotifications = "emailNotifications must be true or false.";
  return { values: errors.form || errors.emailNotifications ? null : { emailNotifications: body.emailNotifications }, errors };
}