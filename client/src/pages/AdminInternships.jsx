import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import AdminLayout from "../components/AdminLayout.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Pagination from "../components/Pagination.jsx";
import SearchInput from "../components/SearchInput.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { deleteInternship, listAdminInternships, updateInternshipStatus } from "../services/adminInternshipService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { formatDuration, formatStipend, payLabel } from "../utils/internshipFormat.js";
import { deadlineInfo } from "../utils/jobFormat.js";
import { formatDate } from "../utils/profile.js";

const PAGE_SIZE = 10;
const TABS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "closed", label: "Closed" },
];
const STATUS_STYLE = {
  pending: "bg-amber-50 text-amber-800",
  approved: "bg-success-soft text-success",
  rejected: "bg-red-50 text-red-700",
  closed: "bg-slate-100 text-slate-600",
};

function Badge({ className, children }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
}

function InternshipRow({ job, busy, onAction, onReject, onDelete }) {
  const deadline = deadlineInfo(job.applicationDeadline);
  const small = "btn-secondary disabled:opacity-60";

  return (
    <li className="card flex flex-col gap-4 p-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="break-words text-base font-bold text-navy">{job.title}</h2>
          <Badge className={STATUS_STYLE[job.status]}>{job.status[0].toUpperCase() + job.status.slice(1)}</Badge>
          {job.status === "approved" && (
            <Badge className={job.isPublished ? "bg-brand-soft text-brand" : "bg-slate-100 text-slate-600"}>
              {job.isPublished ? "Published" : "Not published"}
            </Badge>
          )}
          {job.isLive && <Badge className="bg-success-soft text-success">Live</Badge>}
          {job.isExpired && <Badge className="bg-red-50 text-red-700">Expired</Badge>}
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {job.companyName} · {job.location} · {job.workMode} · {job.internshipType} · {formatDuration(job)} · {payLabel(job)}{formatStipend(job) ? ` (${formatStipend(job)})` : ""}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Deadline {formatDate(job.applicationDeadline)} ({deadline.label}) · {job.vacancies}{" "}
          {job.vacancies === 1 ? "vacancy" : "vacancies"} · /internships/{job.slug}
        </p>
        {job.moderationNote && <p className="mt-2 break-words text-xs text-slate-500">Note: {job.moderationNote}</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        <Link to={`/admin/internships/edit/${job.id}`} className="btn-secondary">
          Edit
        </Link>
        {job.status === "pending" && (
          <>
            <button type="button" disabled={busy} onClick={() => onAction(job, { status: "approved", isPublished: true }, "approved and published")} className="btn-primary disabled:opacity-60">
              Approve and publish
            </button>
            <button type="button" disabled={busy} onClick={() => onAction(job, { status: "approved" }, "approved")} className={small}>
              Approve only
            </button>
            <button type="button" disabled={busy} onClick={() => onReject(job)} className={`${small} text-red-700`}>
              Reject
            </button>
          </>
        )}
        {job.status === "approved" && (
          <>
            <button
              type="button"
              disabled={busy || (!job.isPublished && job.isExpired)}
              title={!job.isPublished && job.isExpired ? "The deadline has passed. Edit the deadline first." : undefined}
              onClick={() => onAction(job, { isPublished: !job.isPublished }, job.isPublished ? "unpublished" : "published")}
              className={small}
            >
              {job.isPublished ? "Unpublish" : "Publish"}
            </button>
            <button type="button" disabled={busy} onClick={() => onAction(job, { status: "closed" }, "closed")} className={small}>
              Close
            </button>
            <button type="button" disabled={busy} onClick={() => onReject(job)} className={`${small} text-red-700`}>
              Reject
            </button>
          </>
        )}
        {job.status === "rejected" && (
          <>
            <button type="button" disabled={busy || job.isExpired} title={job.isExpired ? "The deadline has passed. Edit the deadline first." : undefined} onClick={() => onAction(job, { status: "approved" }, "approved")} className={small}>
              Approve
            </button>
            <button type="button" disabled={busy} onClick={() => onAction(job, { status: "pending" }, "moved back to pending")} className={small}>
              Move to pending
            </button>
          </>
        )}
        {job.status === "closed" && (
          <button type="button" disabled={busy || job.isExpired} title={job.isExpired ? "The deadline has passed. Edit the deadline first." : undefined} onClick={() => onAction(job, { status: "approved" }, "reopened")} className={small}>
            Reopen
          </button>
        )}
        <button
          type="button"
          disabled={busy || job.isPublished}
          title={job.isPublished ? "Unpublish this internship before deleting it" : undefined}
          onClick={() => onDelete(job)}
          className={`${small} text-red-700 disabled:cursor-not-allowed disabled:opacity-50`}
        >
          Delete
        </button>
      </div>
    </li>
  );
}

export default function AdminInternships() {
  const { refreshUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } or { key, error }

  const [notice, setNotice] = useState(location.state?.notice ?? "");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [toReject, setToReject] = useState(null);
  const [rejectNote, setRejectNote] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [working, setWorking] = useState(false);
  const [dialogError, setDialogError] = useState("");

  // The notice came from the form page through the router. Clear it so a refresh does not repeat it.
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname + location.search, { replace: true, state: null });
  }, [location, navigate]);

  // Wait until the admin stops typing before asking the API.
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim().replace(/\s+/g, " ");
      if (next !== search) {
        setSearch(next);
        setPage(1);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const requestKey = JSON.stringify([search, status, page, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    listAdminInternships(
      { search: search || undefined, status: status === "all" ? undefined : status, page, limit: PAGE_SIZE },
      controller.signal
    )
      .then((data) => setResult({ key: requestKey, data }))
      .catch(async (error) => {
        if (isCanceled(error)) return;
        if (error.response?.status === 401) {
          await refreshUser();
          return;
        }
        setResult({ key: requestKey, error: describeApiError(error) });
      });

    return () => controller.abort();
  }, [requestKey, search, status, page, refreshUser]);

  const isCurrent = result !== null && result.key === requestKey;
  const loading = !isCurrent;
  const error = isCurrent ? result.error : undefined;
  const data = result?.data;
  const items = data?.internships ?? [];
  const hasFilters = searchInput.trim() !== "" || status !== "all";
  const counts = data?.counts;
  const totalAll = counts ? Object.values(counts).reduce((sum, value) => sum + value, 0) : null;

  const reload = () => setRetryCount((count) => count + 1);
  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("all");
    setPage(1);
  };

  const runStatus = async (job, body, doneText) => {
    if (busyId) return;
    setBusyId(job.id);
    setNotice("");
    setActionError("");
    try {
      await updateInternshipStatus(job.id, body);
      setNotice(`"${job.title}" was ${doneText}.`);
      reload();
    } catch (failure) {
      if (failure.response?.status === 401) {
        await refreshUser();
        return;
      }
      setActionError(`"${job.title}": ${describeApiError(failure)}`);
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async () => {
    if (!toReject || working) return;
    setWorking(true);
    setDialogError("");
    try {
      const body = { status: "rejected" };
      if (rejectNote.trim()) body.moderationNote = rejectNote.trim();
      await updateInternshipStatus(toReject.id, body);
      setNotice(`"${toReject.title}" was rejected and is hidden from the public.`);
      setToReject(null);
      reload();
    } catch (failure) {
      if (failure.response?.status === 401) {
        await refreshUser();
        return;
      }
      setDialogError(describeApiError(failure));
    } finally {
      setWorking(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete || working) return;
    setWorking(true);
    setDialogError("");
    try {
      await deleteInternship(toDelete.id);
      setNotice(`"${toDelete.title}" was deleted.`);
      setToDelete(null);
      reload();
    } catch (failure) {
      if (failure.response?.status === 401) {
        await refreshUser();
        return;
      }
      setDialogError(describeApiError(failure));
    } finally {
      setWorking(false);
    }
  };

  let statusText = "Loading internships...";
  if (error) statusText = "";
  else if (data && loading) statusText = "Updating results...";
  else if (data) {
    const { total, page: current, limit } = data.pagination;
    statusText =
      items.length > 0 ? `Showing ${(current - 1) * limit + 1}–${Math.min(current * limit, total)} of ${total} internships` : "No internships match your filters";
  }

  return (
    <AdminLayout
      title="Internships"
      subtitle="Create, review, publish and close internship listings. Only approved and published internships that have not expired are shown to the public."
      actions={
        <Link to="/admin/internships/new" className="btn-primary w-full shrink-0 sm:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add internship
        </Link>
      }
    >
      {notice && (
        <div className="mb-6">
          <StatusMessage variant="success">{notice}</StatusMessage>
        </div>
      )}
      {actionError && (
        <div className="mb-6">
          <StatusMessage variant="error">{actionError}</StatusMessage>
        </div>
      )}

      <div className="space-y-4">
        <SearchInput
          id="admin-internship-search"
          label="Search"
          value={searchInput}
          onChange={setSearchInput}
          placeholder="Title, company or skill"
        />

        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {TABS.map((item) => {
            const count = counts ? (item.value === "all" ? totalAll : counts[item.value]) : null;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={status === item.value}
                onClick={() => {
                  setStatus(item.value);
                  setPage(1);
                }}
                className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${
                  status === item.value
                    ? "border-brand bg-brand text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:border-brand hover:text-brand"
                }`}
              >
                {item.label}
                {count !== null && <span className="ml-1.5 opacity-80">({count})</span>}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm text-slate-600">
            {statusText}
          </p>
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="btn-secondary">
              Reset filters
            </button>
          )}
        </div>
      </div>

      <div className="mt-6">
        {error ? (
          <div className="space-y-4">
            <StatusMessage variant="error" title="We could not load the internships">
              {error}
            </StatusMessage>
            <button type="button" onClick={reload} className="btn-primary">
              Try again
            </button>
          </div>
        ) : !data ? (
          <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
            <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
            Loading internships...
          </div>
        ) : items.length > 0 ? (
          <ul aria-busy={loading} className={`space-y-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {items.map((job) => (
              <InternshipRow
                key={job.id}
                job={job}
                busy={busyId !== null || loading}
                onAction={runStatus}
                onReject={(item) => {
                  setDialogError("");
                  setRejectNote("");
                  setToReject(item);
                }}
                onDelete={(item) => {
                  setDialogError("");
                  setToDelete(item);
                }}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No internships found"
            message={
              hasFilters
                ? "No internship matches these filters. Try different words or reset the filters."
                : "There are no internships yet. Add a real internship to get started."
            }
          >
            {data.pagination.total > 0 ? (
              <button type="button" onClick={() => setPage(1)} className="btn-primary">
                Back to the first page
              </button>
            ) : hasFilters ? (
              <button type="button" onClick={resetFilters} className="btn-primary">
                Reset filters
              </button>
            ) : (
              <Link to="/admin/internships/new" className="btn-primary">
                Add internship
              </Link>
            )}
          </EmptyState>
        )}
      </div>

      {data && !error && (
        <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} disabled={loading} />
      )}

      <ConfirmDialog
        open={Boolean(toReject)}
        title="Reject this internship?"
        confirmLabel="Reject internship"
        busy={working}
        error={dialogError}
        onConfirm={confirmReject}
        onCancel={() => {
          if (!working) setToReject(null);
        }}
      >
        <p>
          <strong className="text-navy">“{toReject?.title}”</strong> will be hidden from the public and unpublished. You can approve it again later.
        </p>
        <label htmlFor="reject-note" className="mt-4 block text-sm font-medium text-navy">
          Internal note (optional)
        </label>
        <textarea
          id="reject-note"
          value={rejectNote}
          onChange={(event) => setRejectNote(event.target.value)}
          maxLength={500}
          rows={3}
          disabled={working}
          className="input-field mt-1 w-full"
        />
        <p className="mt-1 text-xs text-slate-500">Only admins can see this note.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this internship?"
        confirmLabel="Delete internship"
        busy={working}
        error={dialogError}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!working) setToDelete(null);
        }}
      >
        <p>
          <strong className="text-navy">“{toDelete?.title}”</strong> will be permanently deleted. This cannot be undone.
        </p>
      </ConfirmDialog>
    </AdminLayout>
  );
}