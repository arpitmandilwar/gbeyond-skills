// One branded layout for every email. Every value is HTML-escaped, so a listing title or a rejection
// reason can never inject markup. A plain-text version is always produced too.

const BRAND = "GBeyond Skills";
const TAGLINE = "Learn. Build. Grow.";

export const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// The site address used in email links. Set APP_URL (or CLIENT_URL) in production.
export const appUrl = () => (process.env.APP_URL || process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");

// title and message come from the notification. actionPath is an already validated internal path.
export function renderEmail({ title, message, actionPath = "", actionLabel = "Open GBeyond Skills" }) {
  const base = appUrl();
  const link = actionPath ? `${base}${actionPath}` : "";
  const settings = `${base}/notifications`;

  const html = `<!doctype html>
<html lang="en"><body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px;"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
      <tr><td style="background:#0f172a;padding:20px 28px;">
        <div style="color:#ffffff;font-size:20px;font-weight:bold;">${escapeHtml(BRAND)}</div>
        <div style="color:#94a3b8;font-size:12px;margin-top:2px;">${escapeHtml(TAGLINE)}</div>
      </td></tr>
      <tr><td style="padding:28px;">
        <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#0f172a;">${escapeHtml(title)}</h1>
        <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#334155;">${escapeHtml(message)}</p>
        ${link ? `<a href="${escapeHtml(link)}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 20px;border-radius:10px;">${escapeHtml(actionLabel)}</a>` : ""}
      </td></tr>
      <tr><td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.5;color:#64748b;">
        You get this email because you have an account on ${escapeHtml(BRAND)}.
        You can turn email notifications off in your <a href="${escapeHtml(settings)}" style="color:#2563eb;">notification settings</a>. In-app notifications always stay on.
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;

  const text = [
    `${BRAND} - ${TAGLINE}`,
    "",
    title,
    "",
    message,
    ...(link ? ["", `${actionLabel}: ${link}`] : []),
    "",
    `You can turn email notifications off here: ${settings} (in-app notifications always stay on).`,
  ].join("\n");

  return { subject: `${BRAND}: ${title}`, html, text };
}