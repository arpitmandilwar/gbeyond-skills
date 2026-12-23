import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../components/AdminLayout.jsx";
import CompanyLogo from "../components/CompanyLogo.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Pagination from "../components/Pagination.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import VerificationBadge from "../components/VerificationBadge.jsx";
import { listCompanies } from "../services/adminManagementService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { VERIFICATION_FILTERS } from "../utils/adminManagement.js";
import { formatDate } from "../utils/profile.js";

const PAGE_SIZE = 10;

// /admin/companies: every company with its owner and verification status.
export default function AdminCompanies() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState(""); // the text that is actually applied
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }

  const requestKey = JSON.stringify([page, status, search, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    listCompanies({ page, limit: PAGE_SIZE, status, search }, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey, page, status, search]);

  const current = result !== null && result.key === requestKey ? result : null;
  const data = current?.data ?? null;
  const items = data?.companies ?? [];
  const filtered = status !== "" || search !== "";

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchText.trim());
  };
  const clearAll = () => {
    setSearchText("");
    setSearch("");
    setStatus("");
    setPage(1);
  };

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading companies...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load the companies">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else if (items.length === 0) {
    body = filtered ? (
      <EmptyState title="No companies match" message="Try different words or change the filter.">
        <button type="button" onClick={clearAll} className="btn-secondary">
          Clear search and filter
        </button>
      </EmptyState>
    ) : (
      <EmptyState title="No companies yet" message="Companies appear here when employers register." />
    );
  } else {
    body = (
      <>
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Company</th>
                <th scope="col" className="px-4 py-3">Owner</th>
                <th scope="col" className="px-4 py-3">Contact email</th>
                <th scope="col" className="px-4 py-3">Registered</th>
                <th scope="col" className="px-4 py-3">Verification</th>
                <th scope="col" className="px-4 py-3">Jobs / Internships</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((company) => (
                <tr key={company.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <CompanyLogo logo={company.logo} name={company.companyName} size="h-10 w-10" />
                      <span className="break-words font-semibold text-navy">{company.companyName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    <p className="break-words">{company.owner?.fullName ?? "-"}</p>
                    {company.owner?.email && <p className="break-all text-xs text-slate-500">{company.owner.email}</p>}
                  </td>
                  <td className="px-4 py-3 break-all text-slate-700">{company.contactEmail || "-"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatDate(company.createdAt)}</td>
                  <td className="px-4 py-3"><VerificationBadge status={company.verificationStatus} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">{company.totalJobs} / {company.totalInternships}</td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/admin/companies/${company.id}`} className="btn-secondary whitespace-nowrap">
                      View details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="space-y-4 md:hidden">
          {items.map((company) => (
            <li key={company.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <CompanyLogo logo={company.logo} name={company.companyName} size="h-10 w-10" />
                  <p className="break-words font-bold text-navy">{company.companyName}</p>
                </div>
                <VerificationBadge status={company.verificationStatus} />
              </div>
              <p className="mt-3 break-words text-sm text-slate-700">{company.owner?.fullName ?? "-"}</p>
              <p className="break-all text-xs text-slate-500">{company.contactEmail || company.owner?.email || ""}</p>
              <p className="mt-2 text-sm text-slate-600">
                Registered {formatDate(company.createdAt)} · {company.totalJobs} jobs · {company.totalInternships} internships
              </p>
              <Link to={`/admin/companies/${company.id}`} className="btn-secondary mt-4 w-full">
                View details
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <AdminLayout title="Companies" subtitle="Review employer companies and approve or reject their verification.">
      <form onSubmit={applySearch} role="search" className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="company-search" className="sr-only">
          Search companies by name, contact email or owner
        </label>
        <input
          id="company-search"
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          maxLength={100}
          placeholder="Search by company, contact email or owner"
          className="input-field flex-1"
        />
        <button type="submit" className="btn-primary sm:w-auto">
          Search
        </button>
      </form>

      <div className="mt-4 max-w-xs">
        <label htmlFor="company-status" className="mb-1 block text-sm font-medium text-slate-700">Verification status</label>
        <select
          id="company-status"
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value);
          }}
          className="input-field"
        >
          <option value="">All statuses</option>
          {VERIFICATION_FILTERS.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
      </div>

      {data && !current.error && (
        <p className="mt-4 text-sm text-slate-500" aria-live="polite">
          {data.pagination.total} {data.pagination.total === 1 ? "company" : "companies"}
        </p>
      )}
      <div className="mt-4">{body}</div>

      {data && !current.error && data.pagination.totalPages > 1 && (
        <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} disabled={!current} />
      )}
    </AdminLayout>
  );
}