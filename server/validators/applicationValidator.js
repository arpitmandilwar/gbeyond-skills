import { COVER_LETTER_MAX, COVER_LETTER_MIN, OBJECT_ID, RESUME_URL_MAX } from "../utils/applicationRules.js";

// The only fields an application may contain. Anything else (student, job, status, appliedAt, ...)
// is refused. The student always comes from the login, the job from the address, the status is set by the server.
const ALLOWED_FIELDS = ["coverLetter", "resumeUrl"];

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function isValidObjectId(value) {
  return typeof value === "string" && OBJECT_ID.test(value);
}

export function validateApplicationInput(body) {
  const errors = {};
  const values = { coverLetter: "", resumeUrl: "" };

  if (!isPlainObject(body)) {
    errors.form = "Send the application as JSON with a coverLetter.";
    return { values, errors };
  }

  const extra = Object.keys(body).filter((key) => !ALLOWED_FIELDS.includes(key));
  if (extra.length > 0) {
    errors.form = `These fields are not allowed: ${extra.slice(0, 5).join(", ")}.`;
    return { values, errors };
  }

  // Cover letter: required text. Objects and arrays are refused, never converted.
  const rawLetter = body.coverLetter;
  if (typeof rawLetter !== "string") {
    errors.coverLetter = "Cover letter is required.";
  } else {
    const letter = rawLetter.replace(CONTROL_CHARS, "").replace(/\r\n/g, "\n").trim();
    if (letter.length === 0) errors.coverLetter = "Cover letter is required.";
    else if (letter.length < COVER_LETTER_MIN) errors.coverLetter = `Cover letter must be at least ${COVER_LETTER_MIN} characters.`;
    else if (letter.length > COVER_LETTER_MAX) errors.coverLetter = `Cover letter must be at most ${COVER_LETTER_MAX} characters.`;
    else values.coverLetter = letter;
  }

  // Resume link: optional. Only plain http(s) web addresses.
  const rawUrl = body.resumeUrl;
  if (rawUrl !== undefined && rawUrl !== null && rawUrl !== "") {
    if (typeof rawUrl !== "string") {
      errors.resumeUrl = "Resume link must be text.";
    } else {
      const url = rawUrl.replace(CONTROL_CHARS, "").trim();
      let valid = url.length > 0 && !/\s/.test(url) && /^https?:\/\//i.test(url);
      if (valid) {
        try {
          const parsed = new URL(url);
          valid = parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          valid = false;
        }
      }
      if (url.length > RESUME_URL_MAX) errors.resumeUrl = `Resume link must be at most ${RESUME_URL_MAX} characters.`;
      else if (!valid) errors.resumeUrl = "Enter a web address starting with http:// or https://.";
      else values.resumeUrl = url;
    }
  }

  return { values, errors };
}