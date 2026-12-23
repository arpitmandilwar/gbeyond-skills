
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import NotificationItem from "./NotificationItem.jsx";
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import {
  announceNotificationsChanged,
  badgeText,
  startUnreadPolling,
} from "../utils/notifications.js";

const POLL_MS = 60_000;
const PREVIEW = 6;

// The bell for the authenticated navbar.
export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [panel, setPanel] = useState({
    status: "idle",
    items: [],
    error: "",
  });
  const [busy, setBusy] = useState(false);

  const rootRef = useRef(null);
  const busyRef = useRef(false);

  // Automatically refresh the unread count.
  useEffect(
    () =>
      startUnreadPolling({
        fetchCount: getUnreadCount,
        onCount: setCount,
        intervalMs: POLL_MS,
      }),
    []
  );

  const loadPanel = useCallback((signal) => {
    setPanel((prev) => ({
      status: "loading",
      items: prev.items,
      error: "",
    }));

    return listNotifications({ page: 1, limit: PREVIEW }, signal)
      .then((data) => {
        setPanel({
          status: "ready",
          items: data.notifications ?? [],
          error: "",
        });
        setCount(Number(data.unreadCount) || 0);
      })
      .catch((error) => {
        if (!isCanceled(error)) {
          setPanel({
            status: "error",
            items: [],
            error: describeApiError(error),
          });
        }
      });
  }, []);

  // Load the latest notifications each time the panel opens.
  useEffect(() => {
    if (!open) return undefined;

    const controller = new AbortController();
    loadPanel(controller.signal);

    return () => controller.abort();
  }, [open, loadPanel]);

  // Close on outside click and on Escape.
  useEffect(() => {
    if (!open) return undefined;

    const onPointer = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleOpenItem = async (notification) => {
    setOpen(false);

    if (notification.isRead) return;

    try {
      const data = await markNotificationRead(notification.id);

      setCount(Number(data.unreadCount) || 0);
      announceNotificationsChanged("bell");
    } catch {
      // The next refresh will show the correct unread count.
    }
  };

  const handleMarkAll = async () => {
    if (busyRef.current) return;

    busyRef.current = true;
    setBusy(true);

    try {
      const data = await markAllNotificationsRead();

      setCount(Number(data.unreadCount) || 0);

      setPanel((prev) => ({
        ...prev,
        items: prev.items.map((item) => ({
          ...item,
          isRead: true,
        })),
      }));

      announceNotificationsChanged("bell");
    } catch (error) {
      setPanel((prev) => ({
        ...prev,
        error: describeApiError(error),
      }));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const label =
    count > 0 ? `Notifications, ${count} unread` : "Notifications";

  let body;

  if (panel.status === "loading" && panel.items.length === 0) {
    body = (
      <div
        className="flex items-center gap-3 px-4 py-6 text-sm text-slate-600"
        role="status"
        aria-live="polite"
      >
        <span
          className="h-5 w-5 animate-spin rounded-full border-4 border-slate-200 border-t-brand"
          aria-hidden="true"
        />
        Loading notifications...
      </div>
    );
  } else if (panel.status === "error") {
    body = (
      <div className="space-y-3 px-4 py-5" role="alert">
        <p className="text-sm text-red-700">
          {panel.error || "We could not load your notifications."}
        </p>

        <button
          type="button"
          onClick={() => loadPanel()}
          className="btn-secondary"
        >
          Try again
        </button>
      </div>
    );
  } else if (panel.items.length === 0) {
    body = (
      <p className="px-4 py-8 text-center text-sm text-slate-600">
        You have no notifications yet.
      </p>
    );
  } else {
    body = (
      <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
        {panel.items.map((item) => (
          <NotificationItem
            key={item.id}
            notification={item}
            compact
            onOpen={handleOpenItem}
          />
        ))}
      </ul>
    );
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />

        {count > 0 && (
          <span
            data-badge
            className="absolute right-0.5 top-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-5 text-white"
          >
            {badgeText(count)}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Notifications"
          className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <h2 className="text-sm font-bold text-navy">
              Notifications
            </h2>

            <button
              type="button"
              onClick={handleMarkAll}
              disabled={busy || count === 0}
              className="text-xs font-semibold text-brand hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
            >
              Mark all as read
            </button>
          </div>

          {body}

          <div className="border-t border-slate-100 px-4 py-3 text-center">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="text-sm font-semibold text-brand hover:underline"
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
