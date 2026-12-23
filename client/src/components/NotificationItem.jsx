import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { safeInternalPath, timeAgo, typeLabel } from "../utils/notifications.js";

// One notification, used by the bell dropdown (compact) and the /notifications page.
// Unread ones are tinted with a dot. If there is a link, the whole text is a link that also marks it as read.
export default function NotificationItem({ notification, compact = false, busy = false, onOpen, onDelete }) {
  const link = safeInternalPath(notification.actionUrl);
  const unread = !notification.isRead;

  const text = (
    <>
      <span className="flex flex-wrap items-center gap-2">
        <span className={`text-sm break-words ${unread ? "font-bold text-navy" : "font-semibold text-slate-700"}`}>{notification.title}</span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">{typeLabel(notification.type)}</span>
      </span>
      <span className={`mt-1 block break-words text-sm ${compact ? "line-clamp-2" : ""} ${unread ? "text-slate-700" : "text-slate-500"}`}>
        {notification.message}
      </span>
      <span className="mt-1 block text-xs text-slate-500">{timeAgo(notification.createdAt)}</span>
    </>
  );

  return (
    <li
      data-unread={unread ? "true" : "false"}
      className={`flex items-start gap-3 ${compact ? "px-4 py-3" : "rounded-2xl border p-4"} ${unread ? "bg-brand-soft/40" : "bg-white"} ${compact ? "" : unread ? "border-brand/30" : "border-slate-200"}`}
    >
      <span
        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${unread ? "bg-brand" : "bg-transparent"}`}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        {link ? (
          <Link to={link} onClick={() => onOpen?.(notification)} className="block min-w-0 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            {text}
          </Link>
        ) : (
          <button
            type="button"
            disabled={busy || !unread}
            onClick={() => onOpen?.(notification)}
            className="block w-full min-w-0 text-left disabled:cursor-default"
          >
            {text}
          </button>
        )}
        {unread && <span className="sr-only">Unread</span>}
      </div>
      {!compact && (
        <button
          type="button"
          disabled={busy}
          onClick={() => onDelete?.(notification)}
          aria-label={`Delete notification: ${notification.title}`}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-red-600 disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </li>
  );
}