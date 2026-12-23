import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, FileEdit, Globe, Plus } from "lucide-react";
import AdminLayout from "../components/AdminLayout.jsx";
import AdminManagementOverview from "../components/AdminManagementOverview.jsx";
import AdminModerationOverview from "../components/AdminModerationOverview.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { listAdminCourses } from "../services/adminCourseService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, counts } or { key, error }

  useEffect(() => {
    const controller = new AbortController();
    const key = retryCount;

    // One request per count, asking for a single course each time. Only the totals are used.
    Promise.all([
      listAdminCourses({ limit: 1 }, controller.signal),
      listAdminCourses({ limit: 1, status: "published" }, controller.signal),
      listAdminCourses({ limit: 1, status: "draft" }, controller.signal),
    ])
      .then(([all, published, draft]) =>
        setResult({
          key,
          counts: { total: all.pagination.total, published: published.pagination.total, draft: draft.pagination.total },
        })
      )
      .catch((error) => {
        if (isCanceled(error)) return;
        setResult({ key, error: describeApiError(error) });
      });

    return () => controller.abort();
  }, [retryCount]);

  const current = result !== null && result.key === retryCount ? result : null;

  const cards = [
    { label: "All courses", key: "total", to: "/admin/courses", Icon: BookOpen },
    { label: "Published", key: "published", to: "/admin/courses?status=published", Icon: Globe },
    { label: "Drafts", key: "draft", to: "/admin/courses?status=draft", Icon: FileEdit },
  ];

  return (
    <AdminLayout
      title={`Welcome, ${user.fullName.split(" ")[0]}`}
      subtitle="Manage the course catalogue. Changes appear on the public site as soon as a course is published."
      actions={
        <Link to="/admin/courses/new" className="btn-primary w-full shrink-0 sm:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add course
        </Link>
      }
    >
      {current?.error ? (
        <div className="space-y-4">
          <StatusMessage variant="error" title="We could not load the course counts">
            {current.error}
          </StatusMessage>
          <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
            Try again
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          {cards.map(({ label, key, to, Icon }) => (
            <Link key={key} to={to} className="card card-hover block p-5">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-3xl font-extrabold text-navy">{current ? current.counts[key] : "–"}</p>
              <p className="mt-1 text-sm text-slate-600">{label}</p>
            </Link>
          ))}
        </div>
      )}

      <AdminManagementOverview />

      <AdminModerationOverview />
      
    </AdminLayout>
  );
}