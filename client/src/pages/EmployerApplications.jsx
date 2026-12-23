import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ApplicationStatusBadge from "../components/ApplicationStatusBadge.jsx";
import EmployerLayout from "../components/EmployerLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Pagination from "../components/Pagination.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { listApplicationOpportunities, listEmployerApplications } from "../services/employerApplicationService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { STATUS_FILTERS, TYPES, detailPath, readType } from "../utils/employerApplications.js";
import { formatDate } from "../utils/profile.js";

const PAGE_SIZE = 10;
const chip = (active) =>
  `rounded-full border px-3 py-1.5 text-sm font-medium ${active ? "border-brand bg-brand-soft text-brand" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`;

// /employer/applications: applications to the employer's own jobs and internships.
export default function EmployerApplications() {
  const [searchParams] = useSearchParams();
  const [type, setType] = useState(() => readType(searchParams.get("type")) ?? "job");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [opportunity, setOpportunity] = useState("");
  const [sort, setSort] = useState("newest");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState(""); // the text that is actually applied
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }
  const [options, setOptions] = useState(null); // { type, items } for the "which job" dropdown

  const requestKey = JSON.stringify([type, page, status, opportunity, sort, search, retryCount]);
  const config = TYPES[type];

  useEffect(() => {
    const controller = new AbortController();
    listEmployerApplications({ type, page, limit: PAGE_SIZE, status, opportunity, sort, search }, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey, type, page, status, opportunity, sort, search]);

  useEffect(() => {
    const controller = new AbortController();
    listApplicationOpportunities(type, controller.signal)
      .then((data) => setOptions({ type, items: data.opportunities }))
      .catch(() => {
        // The dropdown is a convenience. If it fails, the list still works.
      });
    return () => controller.abort();
  }, [type]);

  const current = result !== null && result.key === requestKey ? result : null;
  const data = current?.data ?? null;
  const items = data?.applications ?? [];
  const choices = options && options.type === type ? options.items : [];
  const filtered = status !== "" || opportunity !== "" || search !== "";

  const reset = () => {
    setPage(1);
  };
  const chooseType = (value) => {
    if (value === type) return;
    setType(value);
    setOpportunity(""); // an id from the other tab means nothing here
    reset();
  };
  const applySearch = (event) => {
    event.preventDefault();
    reset();
    setSearch(searchText.trim());
  };
  const clearAll = () => {
    setSearchText("");
    setSearch("");
    setStatus("");
    setOpportunity("");
    reset();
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
        <StatusMessage variant="error" title="We could not load your applications">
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
      <EmptyState
        title={`No ${config.singular} applications yet`}
        message={`When students apply to your ${config.plural}, they will appear here. Only approved and published ${config.plural} can receive applications.`}
      >
        <Link to={`/employer/${config.plural}`} className="btn-secondary">
          Manage my {config.plural}
        </Link>
      </EmptyState>
    );
  } else {
    body = (
      <>
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Applicant</th>
                <th scope="col" className="px-4 py-3">{type === "job" ? "Job" : "Internship"}</th>
                <th scope="col" className="px-4 py-3">Company</th>
                <th scope="col" className="px-4 py-3">Applied</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">
                    <p className="break-words font-semibold text-navy">{item.applicant.fullName}</p>
                    {item.applicant.email && <p className="break-all text-xs text-slate-500">{item.applicant.email}</p>}
                  </td>
                  <td className="px-4 py-3 break-words text-slate-700">{item.opportunity?.title ?? "Listing removed"}</td>
                  <td className="px-4 py-3 break-words text-slate-700">{item.opportunity?.companyName || "-"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatDate(item.appliedAt)}</td>
                  <td className="px-4 py-3"><ApplicationStatusBadge status={item.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link to={detailPath(type, item.id)} className="btn-secondary whitespace-nowrap">
                      View Application
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="space-y-4 md:hidden">
          {items.map((item) => (
            <li key={item.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-bold text-navy">{item.applicant.fullName}</p>
                  {item.applicant.email && <p className="break-all text-xs text-slate-500">{item.applicant.email}</p>}
                </div>
                <ApplicationStatusBadge status={item.status} />
              </div>
              <p className="mt-3 break-words text-sm text-slate-700">{item.opportunity?.title ?? "Listing removed"}</p>
              <p className="text-sm text-slate-500">
                {item.opportunity?.companyName ? `${item.opportunity.companyName} · ` : ""}Applied {formatDate(item.appliedAt)}
              </p>
              <Link to={detailPath(type, item.id)} className="btn-secondary mt-4 w-full">
                View Application
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <EmployerLayout
      eyebrow="Employer account"
      title="Applications"
      subtitle="Review the students who applied to your jobs and internships. Only your own listings appear here."
    >
      <div className="flex flex-wrap gap-2" role="group" aria-label="Application type">
        {Object.entries(TYPES).map(([value, info]) => (
          <button key={value} type="button" onClick={() => chooseType(value)} aria-pressed={type === value} className={chip(type === value)}>
            {info.label}
          </button>
        ))}
      </div>

      <form onSubmit={applySearch} role="search" className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="application-search" className="sr-only">
          Search by applicant name or {config.singular} title
        </label>
        <input
          id="application-search"
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          maxLength={100}
          placeholder={`Search by applicant name or ${config.singular} title`}
          className="input-field flex-1"
        />
        <button type="submit" className="btn-primary sm:w-auto">
          Search
        </button>
      </form>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="application-status" className="mb-1 block text-sm font-medium text-slate-700">Status</label>
          <select
            id="application-status"
            value={status}
            onChange={(event) => {
              reset();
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
          <label htmlFor="application-opportunity" className="mb-1 block text-sm font-medium text-slate-700">
            {type === "job" ? "Job" : "Internship"}
          </label>
          <select
            id="application-opportunity"
            value={opportunity}
            onChange={(event) => {
              reset();
              setOpportunity(event.target.value);
            }}
            className="input-field"
          >
            <option value="">All {config.plural}</option>
            {choices.map((item) => (
              <option key={item.id} value={item.id}>{item.title}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="application-sort" className="mb-1 block text-sm font-medium text-slate-700">Sort by date</label>
          <select
            id="application-sort"
            value={sort}
            onChange={(event) => {
              reset();
              setSort(event.target.value);
            }}
            className="input-field"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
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
    </EmployerLayout>
  );
}