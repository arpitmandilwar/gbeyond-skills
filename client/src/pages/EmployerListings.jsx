import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Pencil, Plus, XCircle } from "lucide-react";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import EmployerLayout from "../components/EmployerLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ListingStatusBadge from "../components/ListingStatusBadge.jsx";
import Pagination from "../components/Pagination.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { closeListing, listListings } from "../services/employerListingService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { KINDS, STATUS_INFO, STATUS_ORDER } from "../utils/employerListings.js";
import { formatDate } from "../utils/profile.js";

const PAGE_SIZE = 10;

// /employer/jobs and /employer/internships: the employer's own listings, with search, a status filter and close.
export default function EmployerListings({ kind }) {
  const config = KINDS[kind];
  const location = useLocation();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState(""); // the text that is actually applied
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }
  const [toClose, setToClose] = useState(null);
  const [closing, setClosing] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice ?? "");

  const requestKey = JSON.stringify([kind, page, status, search, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    listListings(kind, { page, limit: PAGE_SIZE, status, search }, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey, kind, page, status, search]);

  const current = result !== null && result.key === requestKey ? result : null;
  const data = current?.data ?? null;
  const items = data?.[config.plural] ?? [];
  const counts = data?.counts ?? null;
  const filtered = status !== "" || search !== "";

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchText.trim());
    setNotice("");
  };

  const chooseStatus = (value) => {
    setPage(1);
    setStatus(value);
    setNotice("");
  };

  const confirmClose = async () => {
    if (closing || !toClose) return;
    setClosing(true);
    setDialogError("");
    try {
      const response = await closeListing(kind, toClose.id);
      setNotice(response.message);
      setToClose(null);
      setRetryCount((count) => count + 1);
    } catch (error) {
      setDialogError(describeApiError(error));
    } finally {
      setClosing(false);
    }
  };

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading your {config.plural}...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title={`We could not load your ${config.plural}`}>
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else if (items.length === 0) {
    body = filtered ? (
      <EmptyState title={`No ${config.plural} match`} message="Try different words or choose another status.">
        <button
          type="button"
          onClick={() => {
            setSearchText("");
            setSearch("");
            setStatus("");
            setPage(1);
          }}
          className="btn-secondary"
        >
          Clear search and filter
        </button>
      </EmptyState>
    ) : (
      <EmptyState title={`You have not posted any ${config.plural} yet`} message={`Create your first ${config.noun}. Save it as a draft, or submit it for approval.`}>
        <Link to={`${config.path}/new`} className="btn-primary">
          Post a {config.noun}
        </Link>
      </EmptyState>
    );
  } else {
    body = (
      <ul className="space-y-4">
        {items.map((item) => (
          <li key={item.id} className="card p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="break-words text-lg font-bold text-navy">{item.title}</h2>
                  <ListingStatusBadge status={item.status} />
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {[item.location, item.workMode, kind === "job" ? item.employmentType : item.internshipType].filter(Boolean).join(" · ")}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Deadline {formatDate(item.applicationDeadline)} · {item.vacancies} {item.vacancies === 1 ? "vacancy" : "vacancies"} · Updated {formatDate(item.updatedAt)}
                </p>
                {item.status === "approved" && (
                  <p className="mt-2 text-sm text-slate-600">{item.isLive ? "Visible to students." : "Approved, but not visible to students yet."}</p>
                )}
                {item.status === "pending" && <p className="mt-2 text-sm text-slate-600">Waiting for admin approval. Not visible to students.</p>}
                {item.status === "rejected" && (
                  <p className="mt-2 text-sm text-red-700">Rejected{item.moderationNote ? `: ${item.moderationNote}` : "."} Edit it and submit it again.</p>
                )}
              </div>
              {item.status !== "closed" && (
                <div className="flex shrink-0 gap-2">
                  <Link to={`${config.path}/${item.id}/edit`} className="btn-secondary">
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setDialogError("");
                      setToClose(item);
                    }}
                    className="btn-secondary"
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Close
                  </button>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <EmployerLayout
      eyebrow="Employer account"
      title={config.heading}
      subtitle={`Create, edit and close your ${config.plural}. Only approved and published ones are visible to students.`}
      actions={
        <Link to={`${config.path}/new`} className="btn-primary w-full shrink-0 sm:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Post a {config.noun}
        </Link>
      }
    >
      {notice && (
        <div className="mb-6">
          <StatusMessage variant="success">{notice}</StatusMessage>
        </div>
      )}

      <form onSubmit={applySearch} role="search" className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="listing-search" className="sr-only">
          Search your {config.plural} by title
        </label>
        <input
          id="listing-search"
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          maxLength={100}
          placeholder={`Search your ${config.plural} by title`}
          className="input-field flex-1"
        />
        <button type="submit" className="btn-primary sm:w-auto">
          Search
        </button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        <button
          type="button"
          onClick={() => chooseStatus("")}
          aria-pressed={status === ""}
          className={`rounded-full border px-3 py-1.5 text-sm font-medium ${status === "" ? "border-brand bg-brand-soft text-brand" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
        >
          All{counts ? ` (${counts.all})` : ""}
        </button>
        {STATUS_ORDER.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => chooseStatus(name)}
            aria-pressed={status === name}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium ${status === name ? "border-brand bg-brand-soft text-brand" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
          >
            {STATUS_INFO[name].label}
            {counts ? ` (${counts[name]})` : ""}
          </button>
        ))}
      </div>

      <div className="mt-6">{body}</div>

      {data && !current.error && data.pagination.totalPages > 1 && (
        <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} disabled={!current} />
      )}

      <ConfirmDialog
        open={Boolean(toClose)}
        title={`Close this ${config.noun}?`}
        confirmLabel={`Close ${config.noun}`}
        busy={closing}
        error={dialogError}
        onConfirm={confirmClose}
        onCancel={() => {
          if (!closing) setToClose(null);
        }}
      >
        <p>
          <strong className="text-navy">“{toClose?.title}”</strong> will be hidden from students and will stop accepting applications. A closed {config.noun} cannot be edited or reopened by you.
        </p>
      </ConfirmDialog>
    </EmployerLayout>
  );
}