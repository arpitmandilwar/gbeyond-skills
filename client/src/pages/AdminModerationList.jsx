import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../components/AdminLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ListingStatusBadge from "../components/ListingStatusBadge.jsx";
import Pagination from "../components/Pagination.jsx";
import PublicationBadge from "../components/PublicationBadge.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { listAdminListings } from "../services/adminModerationService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { LISTING_STATUS_FILTERS, MODERATION_KINDS, PUBLISHED_FILTERS } from "../utils/adminModeration.js";
import { formatDate } from "../utils/profile.js";

const PAGE_SIZE = 10;

// /admin/jobs and /admin/internships: everything employers submitted, with search, filters and a link to review each one.
// Use it with key={kind} in the routes, so switching between jobs and internships starts with fresh filters.
export default function AdminModerationList({ kind }) {
  const config = MODERATION_KINDS[kind];
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [published, setPublished] = useState("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState(""); // the text that is actually applied
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }

  const requestKey = JSON.stringify([kind, page, status, published, search, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    listAdminListings(kind, { page, limit: PAGE_SIZE, status, published, search }, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey, kind, page, status, published, search]);

  const current = result !== null && result.key === requestKey ? result : null;
  const data = current?.data ?? null;
  const items = data?.[config.plural] ?? [];
  const filtered = status !== "" || published !== "" || search !== "";

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchText.trim());
  };
  const clearAll = () => {
    setSearchText("");
    setSearch("");
    setStatus("");
    setPublished("");
    setPage(1);
  };

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading {config.plural}...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title={`We could not load the ${config.plural}`}>
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else if (items.length === 0) {
    body = filtered ? (
      <EmptyState title={`No ${config.plural} match`} message="Try different words or change the filters.">
        <button type="button" onClick={clearAll} className="btn-secondary">
          Clear search and filters
        </button>
      </EmptyState>
    ) : (
      <EmptyState title={`No ${config.plural} yet`} message={`${config.Noun}s appear here after employers submit them for approval.`} />
    );
  } else {
    body = (
      <>
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white lg:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Title</th>
                <th scope="col" className="px-4 py-3">Company</th>
                <th scope="col" className="px-4 py-3">Employer</th>
                <th scope="col" className="px-4 py-3">Submitted</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Publication</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 break-words font-semibold text-navy">{item.title}</td>
                  <td className="px-4 py-3 break-words text-slate-700">{item.companyName}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {item.employer ? (
                      <>
                        <p className="break-words">{item.employer.fullName}</p>
                        <p className="break-all text-xs text-slate-500">{item.employer.email}</p>
                      </>
                    ) : (
                      "Added by admin"
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatDate(item.submittedAt ?? item.createdAt)}</td>
                  <td className="px-4 py-3"><ListingStatusBadge status={item.status} /></td>
                  <td className="px-4 py-3"><PublicationBadge published={item.isPublished} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link to={config.detailPath(item.id)} className="btn-secondary whitespace-nowrap">
                      View details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="space-y-4 lg:hidden">
          {items.map((item) => (
            <li key={item.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-bold text-navy">{item.title}</p>
                  <p className="break-words text-sm text-slate-600">{item.companyName}</p>
                </div>
                <ListingStatusBadge status={item.status} />
              </div>
              <p className="mt-3 break-words text-sm text-slate-700">{item.employer ? item.employer.fullName : "Added by admin"}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                <span>Submitted {formatDate(item.submittedAt ?? item.createdAt)}</span>
                <PublicationBadge published={item.isPublished} />
              </div>
              <Link to={config.detailPath(item.id)} className="btn-secondary mt-4 w-full">
                View details
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <AdminLayout title={config.heading} subtitle={config.subtitle}>
      <form onSubmit={applySearch} role="search" className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="moderation-search" className="sr-only">
          Search {config.plural} by title or company
        </label>
        <input
          id="moderation-search"
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          maxLength={100}
          placeholder="Search by title or company"
          className="input-field flex-1"
        />
        <button type="submit" className="btn-primary sm:w-auto">
          Search
        </button>
      </form>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="moderation-status" className="mb-1 block text-sm font-medium text-slate-700">Status</label>
          <select
            id="moderation-status"
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
            className="input-field"
          >
            <option value="">All statuses</option>
            {LISTING_STATUS_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
                {data?.counts ? ` (${data.counts[item.value] ?? 0})` : ""}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="moderation-published" className="mb-1 block text-sm font-medium text-slate-700">Publication</label>
          <select
            id="moderation-published"
            value={published}
            onChange={(event) => {
              setPage(1);
              setPublished(event.target.value);
            }}
            className="input-field"
          >
            <option value="">Published and not published</option>
            {PUBLISHED_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>
      </div>

      {data && !current.error && (
        <p className="mt-4 text-sm text-slate-500" aria-live="polite">
          {data.pagination.total} {data.pagination.total === 1 ? config.noun : config.plural}
        </p>
      )}
      <div className="mt-4">{body}</div>

      {data && !current.error && data.pagination.totalPages > 1 && (
        <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} disabled={!current} />
      )}
    </AdminLayout>
  );
}