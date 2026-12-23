
 // Internal navigation path validation
export function safeInternalPath(value) {
  if (typeof value !== "string" || value === "" || value.length > 300) return "";
  if (value[0] !== "/" || value[1] === "/" || value[1] === "\\") return "";
  if (/[\\\s]/.test(value) || [...value].some((char) => char.charCodeAt(0) < 32)) return "";
  return value;
}

export const TYPE_LABELS = {
  application_submitted: "Application",
  application_under_review: "Application",
  application_shortlisted: "Application",
  application_rejected: "Application",
  course_completed: "Course",
  certificate_issued: "Certificate",
  company_approved: "Company",
  company_rejected: "Company",
  listing_approved: "Listing",
  listing_rejected: "Listing",
  new_application: "Application",
  company_verification_request: "Review needed",
  listing_approval_request: "Review needed",
};

export const typeLabel = (type) => TYPE_LABELS[type] ?? "Update";

// Relative notification time
export function timeAgo(value, now = Date.now()) {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return "";

  const seconds = Math.max(0, Math.round((now - time) / 1000));

  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

  const days = Math.floor(hours / 24);
  if (days < 8) return `${days} day${days === 1 ? "" : "s"} ago`;

  return new Date(time).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Notification polling
export function startUnreadPolling({
  fetchCount,
  onCount,
  intervalMs = 60_000,
  doc = document,
  win = window,
}) {
  let controller = new AbortController();
  let stopped = false;

  const refresh = () => {
    controller.abort();
    controller = new AbortController();

    fetchCount(controller.signal)
      .then((data) => {
        if (!stopped) onCount(Number(data?.unreadCount) || 0);
      })
      .catch(() => {});
  };

  const onTick = () => {
    if (doc.visibilityState !== "hidden") refresh();
  };

  const onChanged = (event) => {
    if (event?.detail?.source !== "bell") refresh();
  };

  refresh();

  const timer = setInterval(onTick, intervalMs);
  doc.addEventListener("visibilitychange", onTick);
  win.addEventListener(NOTIFICATIONS_CHANGED, onChanged);

  return () => {
    stopped = true;
    controller.abort();
    clearInterval(timer);
    doc.removeEventListener("visibilitychange", onTick);
    win.removeEventListener(NOTIFICATIONS_CHANGED, onChanged);
  };
}

// Notification synchronization event
export const NOTIFICATIONS_CHANGED = "gbeyond:notifications-changed";

export function announceNotificationsChanged(source) {
  try {
    window.dispatchEvent(
      new CustomEvent(NOTIFICATIONS_CHANGED, { detail: { source } })
    );
  } catch {
    // No window or CustomEvent available.
  }
}

// Badge displays 99+ for large numbers
export const badgeText = (count) => (count > 99 ? "99+" : String(count));
