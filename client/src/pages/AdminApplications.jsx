import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../components/AdminLayout.jsx";
import ApplicationStatusBadge from "../components/ApplicationStatusBadge.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Pagination from "../components/Pagination.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { listAdminApplications } from "../services/adminModerationService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { APPLICATION_SORTS, APPLICATION_TYPE_FILTERS, applicationDetailPath } from "../utils/adminModeration.js";
import { STATUS_FILTERS, TYPES } from "../utils/employerApplications.js";
import { formatDate } from "../utils/profile.js";

const PAGE_SIZE = 10;

// /admin/applications: every job and internship application, read only. Employers decide on applications, not admins.
export default function AdminApplications() {
  const [page, setPage] = useState(1);
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState(""); // the text that is actually applied
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }

  const requestKey = JSON.stringify([page, type, status, sort, search, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    listAdminApplications({ page, limit: PAGE_SIZE, type, status, sort, search }, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey, page, type, status, sort, search]);

  const current = result !== null && result.key === requestKey ? result : null;
  const data = current?.data ?? null;
  const items = data?.applications ?? [];
  const filtered = type !== "" || status !== "" || search !== "";

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchText.trim());
  };
  const clearAll = () => {
    setSearchText("");
    setSearch("");
    setType("");
    setStatus("");
    setPage(1);
  };

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading applications...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load the applications">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else if (items.length === 0) {
    body = filtered ? (
      <EmptyState title="No applications match" message="Try different words or change the filters.">
        <button type="button" onClick={clearAll} className="btn-secondary">
          Clear search and filters
        </button>
      </EmptyState>
    ) : (
      <EmptyState title="No applications yet" message="Applications appear here when students apply to jobs and internships." />
    );
  } else {
    body = (
      <>
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white lg:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Applicant</th>
                <th scope="col" className="px-4 py-3">Opportunity</th>
                <th scope="col" className="px-4 py-3">Company</th>
                <th scope="col" className="px-4 py-3">Applied</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={`${item.type}-${item.id}`}>
                  <td className="px-4 py-3">
                    <p className="break-words font-semibold text-navy">{item.applicant?.fullName ?? "Unknown applicant"}</p>
                    {item.applicant?.email && <p className="break-all text-xs text-slate-500">{item.applicant.email}</p>}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    <p className="break-words">{item.opportunity?.title ?? "Removed listing"}</p>
                    <p className="text-xs text-slate-500">{TYPES[item.type]?.singular === "job" ? "Job" : "Internship"}</p>
                  </td>
                  <td className="px-4 py-3 break-words text-slate-700">{item.opportunity?.companyName ?? "-"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatDate(item.appliedAt)}</td>
                  <td className="px-4 py-3"><ApplicationStatusBadge status={item.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link to={applicationDetailPath(item.type, item.id)} className="btn-secondary whitespace-nowrap">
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
            <li key={`${item.type}-${item.id}`} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-bold text-navy">{item.applicant?.fullName ?? "Unknown applicant"}</p>
                  {item.applicant?.email && <p className="break-all text-xs text-slate-500">{item.applicant.email}</p>}
                </div>
                <ApplicationStatusBadge status={item.status} />
              </div>
              <p className="mt-3 break-words text-sm text-slate-700">
                {item.opportunity?.title ?? "Removed listing"} · {item.opportunity?.companyName ?? "-"}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {item.type === "job" ? "Job" : "Internship"} · Applied {formatDate(item.appliedAt)}
              </p>
              <Link to={applicationDetailPath(item.type, item.id)} className="btn-secondary mt-4 w-full">
                View details
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <AdminLayout title="Applications" subtitle="Every job and internship application. This is a read-only view: employers make the decisions.">
      <form onSubmit={applySearch} role="search" className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="application-search" className="sr-only">
          Search by applicant, opportunity or company
        </label>
        <input
          id="application-search"
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          maxLength={100}
          placeholder="Search by applicant, opportunity or company"
          className="input-field flex-1"
        />
        <button type="submit" className="btn-primary sm:w-auto">
          Search
        </button>
      </form>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="application-type" className="mb-1 block text-sm font-medium text-slate-700">Type</label>
          <select
            id="application-type"
            value={type}
            onChange={(event) => {
              setPage(1);
              setType(event.target.value);
            }}
            className="input-field"
          >
            <option value="">Jobs and internships</option>
            {APPLICATION_TYPE_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="application-status" className="mb-1 block text-sm font-medium text-slate-700">Status</label>
          <select
            id="application-status"
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
            className="input-field"
          >
            <option value="">All statuses</option>
            {STATUS_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="application-sort" className="mb-1 block text-sm font-medium text-slate-700">Sort by date</label>
          <select
            id="application-sort"
            value={sort}
            onChange={(event) => {
              setPage(1);
              setSort(event.target.value);
            }}
            className="input-field"
          >
            {APPLICATION_SORTS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>
      </div>

      {data && !current.error && (
        <p className="mt-4 text-sm text-slate-500" aria-live="polite">
          {data.pagination.total} {data.pagination.total === 1 ? "application" : "applications"}
        </p>
      )}
      <div className="mt-4">{body}</div>

      {data && !current.error && data.pagination.totalPages > 1 && (
        <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} disabled={!current} />
      )}
    </AdminLayout>
  );
}