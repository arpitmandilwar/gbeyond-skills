import { useEffect, useRef, useState } from "react";
import AdminLayout from "../components/AdminLayout.jsx";
import DashboardLayout from "../components/DashboardLayout.jsx";
import EmployerLayout from "../components/EmployerLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import NotificationItem from "../components/NotificationItem.jsx";
import Pagination from "../components/Pagination.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import {
  deleteNotification,
  getNotificationPreferences,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
} from "../services/notificationService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";

const PAGE_SIZE = 10;
const SUBTITLE = "Updates about your applications, listings and account.";

// /notifications (protected route, every role). It uses the layout of the logged-in person's role.
export default function Notifications() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState(""); // "" = all, "true" = unread only
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null); // { variant, text }
  const busyRef = useRef(false);

  const [prefs, setPrefs] = useState({ status: "loading", emailNotifications: true, emailAvailable: false, error: "" });
  const [prefsSaving, setPrefsSaving] = useState(false);
  const savingRef = useRef(false);

  const requestKey = JSON.stringify([page, filter, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    listNotifications({ page, limit: PAGE_SIZE, unread: filter }, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey, page, filter]);

  useEffect(() => {
    const controller = new AbortController();
    getNotificationPreferences(controller.signal)
      .then((data) =>
        setPrefs({ status: "ready", emailNotifications: data.preferences.emailNotifications, emailAvailable: Boolean(data.emailAvailable), error: "" })
      )
      .catch((error) => {
        if (!isCanceled(error)) setPrefs((prev) => ({ ...prev, status: "error", error: describeApiError(error) }));
      });
    return () => controller.abort();
  }, []);

  const current = result !== null && result.key === requestKey ? result : null;
  const data = current?.data ?? null;
  const items = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  const refresh = () => setRetryCount((count) => count + 1);

  const guarded = async (task) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      await task();
    } catch (error) {
      setNotice({ variant: "error", text: describeApiError(error) });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleOpen = (notification) => {
    if (notification.isRead) return;
    guarded(async () => {
      await markNotificationRead(notification.id);
      refresh();
    });
  };
  const handleMarkAll = () =>
    guarded(async () => {
      await markAllNotificationsRead();
      refresh();
    });
  const handleDelete = (notification) =>
    guarded(async () => {
      await deleteNotification(notification.id);
      // Deleting the last item of a page goes back one page.
      if (items.length === 1 && page > 1) setPage(page - 1);
      else refresh();
    });

  const handleEmailToggle = async (event) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setPrefsSaving(true);
    setNotice(null);
    try {
      const saved = await updateNotificationPreferences(event.target.checked);
      setPrefs((prev) => ({ ...prev, emailNotifications: saved.preferences.emailNotifications, emailAvailable: Boolean(saved.emailAvailable) }));
      setNotice({ variant: "success", text: saved.message });
    } catch (error) {
      setNotice({ variant: "error", text: describeApiError(error) });
    } finally {
      savingRef.current = false;
      setPrefsSaving(false);
    }
  };

  let list;
  if (!current) {
    list = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading notifications...
      </div>
    );
  } else if (current.error) {
    list = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load your notifications">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={refresh} className="btn-primary">Try again</button>
      </div>
    );
  } else if (items.length === 0) {
    list =
      filter === "true" ? (
        <EmptyState title="No unread notifications" message="You are all caught up.">
          <button type="button" onClick={() => { setFilter(""); setPage(1); }} className="btn-secondary">Show all notifications</button>
        </EmptyState>
      ) : (
        <EmptyState title="No notifications yet" message="When something happens with your applications, listings or account, it will appear here." />
      );
  } else {
    list = (
      <>
        <ul className="space-y-3">
          {items.map((item) => (
            <NotificationItem key={item.id} notification={item} busy={busy} onOpen={handleOpen} onDelete={handleDelete} />
          ))}
        </ul>
        {data.pagination?.totalPages > 1 && (
          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
        )}
      </>
    );
  }

  const content = (
    <div className="space-y-6">
      {notice && (
        <StatusMessage variant={notice.variant} title={notice.variant === "error" ? "Something went wrong" : "Saved"}>
          {notice.text}
        </StatusMessage>
      )}

      <section aria-labelledby="email-settings" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <h2 id="email-settings" className="text-base font-bold text-navy">Email notifications</h2>
        <p className="mt-1 text-sm text-slate-600">
          Choose whether we also email you about application updates, approvals and certificates. Notifications in the app are always kept.
        </p>
        {prefs.status === "loading" && <p className="mt-3 text-sm text-slate-500" role="status">Loading your settings...</p>}
        {prefs.status === "error" && <p className="mt-3 text-sm text-red-700" role="alert">{prefs.error}</p>}
        {prefs.status === "ready" && (
          <>
            <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={prefs.emailNotifications}
                disabled={prefsSaving}
                onChange={handleEmailToggle}
                className="h-5 w-5 rounded border-slate-300 text-brand focus:ring-brand"
              />
              Send me email notifications
            </label>
            {!prefs.emailAvailable && (
              <p className="mt-1 text-xs text-slate-500">Email delivery is not switched on for this site right now. Your choice is saved for when it is.</p>
            )}
          </>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="group" aria-label="Filter notifications">
          {[["", "All"], ["true", "Unread"]].map(([value, text]) => (
            <button
              key={value || "all"}
              type="button"
              aria-pressed={filter === value}
              onClick={() => { setFilter(value); setPage(1); }}
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold ${filter === value ? "bg-brand text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
            >
              {text}
            </button>
          ))}
        </div>
        <button type="button" onClick={handleMarkAll} disabled={busy || unreadCount === 0} className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50">
          Mark all as read{unreadCount > 0 ? ` (${unreadCount})` : ""}
        </button>
      </div>

      {list}
    </div>
  );

  if (user?.role === "admin") return <AdminLayout title="Notifications" subtitle={SUBTITLE}>{content}</AdminLayout>;
  if (user?.role === "employer") return <EmployerLayout title="Notifications" subtitle={SUBTITLE}>{content}</EmployerLayout>;
  return (
    <DashboardLayout title="Notifications">
      <p className="mb-6 text-slate-600">{SUBTITLE}</p>
      {content}
    </DashboardLayout>
  );
}