// Optional email. The app works exactly the same with email off, with Nodemailer not installed,
// or with the mail server down: sending never throws and is never awaited by a request.
//
// Settings (all from the environment, nothing is hardcoded):
//   EMAIL_ENABLED=true  SMTP_HOST  SMTP_PORT  SMTP_USER  SMTP_PASS  EMAIL_FROM

let transport = null;
let transportOverride = null; // tests only
let warnedMissing = false;
const pending = new Set();

export const isEmailEnabled = () => String(process.env.EMAIL_ENABLED || "").toLowerCase() === "true";

// True only when email is on AND the required settings exist. Never returns the settings themselves.
export const isEmailConfigured = () =>
  isEmailEnabled() && Boolean(process.env.SMTP_HOST) && Boolean(process.env.SMTP_PORT) && Boolean(process.env.EMAIL_FROM);

// Tests inject a fake transport ({ sendMail }) so no real email is ever sent. Pass null to remove it.
export function __setTransportForTests(fake) {
  transportOverride = fake;
  transport = null;
}

async function getTransport() {
  if (transportOverride) return transportOverride;
  if (transport) return transport;
  // Loaded only when email is really used, so the server starts without the package when email is off.
  const mod = await import("nodemailer");
  const nodemailer = mod.default ?? mod;
  const port = Number(process.env.SMTP_PORT);
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transport;
}

// Resolves true when the mail was handed to the mail server, false otherwise. Never rejects.
export async function sendEmail({ to, subject, html, text }) {
  try {
    if (!isEmailEnabled()) return false;
    // Automated tests never send real mail unless they inject a fake transport.
    if (process.env.NODE_ENV === "test" && !transportOverride) return false;
    if (!isEmailConfigured()) {
      if (!warnedMissing) {
        warnedMissing = true;
        console.warn("EMAIL_ENABLED is true but SMTP_HOST, SMTP_PORT or EMAIL_FROM is missing. Email is skipped.");
      }
      return false;
    }
    if (typeof to !== "string" || !to.includes("@")) return false;
    const mailer = await getTransport();
    await mailer.sendMail({ from: process.env.EMAIL_FROM, to, subject, html, text });
    return true;
  } catch (error) {
    // Only the message is logged: never the password, the host settings or the mail content.
    console.error("Email could not be sent:", error?.message ?? "unknown error");
    return false;
  }
}

// Fire and forget: the caller does not wait. flushEmails() lets tests wait for the queue.
export function queueEmail(message) {
  const job = sendEmail(message).finally(() => pending.delete(job));
  pending.add(job);
  return job;
}

export const flushEmails = () => Promise.allSettled([...pending]);