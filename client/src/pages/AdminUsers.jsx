import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../components/AdminLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Pagination from "../components/Pagination.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import UserStatusBadge from "../components/UserStatusBadge.jsx";
import { listUsers } from "../services/adminManagementService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { ROLE_FILTERS, ROLE_LABEL, USER_STATUS_FILTERS } from "../utils/adminManagement.js";
import { formatDate } from "../utils/profile.js";

const PAGE_SIZE = 10;

// /admin/users: student and employer accounts, with search, filters and a link to each account.
export default function AdminUsers() {
  const [page, setPage] = useState(1);
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState(""); // the text that is actually applied
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }

  const requestKey = JSON.stringify([page, role, status, search, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    listUsers({ page, limit: PAGE_SIZE, role, status, search }, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey, page, role, status, search]);

  const current = result !== null && result.key === requestKey ? result : null;
  const data = current?.data ?? null;
  const items = data?.users ?? [];
  const filtered = role !== "" || status !== "" || search !== "";

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchText.trim());
  };
  const clearAll = () => {
    setSearchText("");
    setSearch("");
    setRole("");
    setStatus("");
    setPage(1);
  };

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading users...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load the users">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else if (items.length === 0) {
    body = filtered ? (
      <EmptyState title="No users match" message="Try different words or change the filters.">
        <button type="button" onClick={clearAll} className="btn-secondary">
          Clear search and filters
        </button>
      </EmptyState>
    ) : (
      <EmptyState title="No users yet" message="Student and employer accounts will appear here once people register." />
    );
  } else {
    body = (
      <>
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Name</th>
                <th scope="col" className="px-4 py-3">Email</th>
                <th scope="col" className="px-4 py-3">Role</th>
                <th scope="col" className="px-4 py-3">Registered</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((user) => (
                <tr key={user.id}>
                  <td className="px-4 py-3 break-words font-semibold text-navy">{user.fullName}</td>
                  <td className="px-4 py-3 break-all text-slate-700">{user.email}</td>
                  <td className="px-4 py-3 text-slate-700">{ROLE_LABEL[user.role] ?? user.role}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatDate(user.createdAt)}</td>
                  <td className="px-4 py-3"><UserStatusBadge status={user.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/admin/users/${user.id}`} className="btn-secondary whitespace-nowrap">
                      View details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="space-y-4 md:hidden">
          {items.map((user) => (
            <li key={user.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-bold text-navy">{user.fullName}</p>
                  <p className="break-all text-xs text-slate-500">{user.email}</p>
                </div>
                <UserStatusBadge status={user.status} />
              </div>
              <p className="mt-3 text-sm text-slate-600">
                {ROLE_LABEL[user.role] ?? user.role} · Registered {formatDate(user.createdAt)}
              </p>
              <Link to={`/admin/users/${user.id}`} className="btn-secondary mt-4 w-full">
                View details
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <AdminLayout title="Users" subtitle="Student and employer accounts. Deactivating an account stops it from logging in. Nothing is deleted.">
      <form onSubmit={applySearch} role="search" className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="user-search" className="sr-only">
          Search users by name or email
        </label>
        <input
          id="user-search"
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          maxLength={100}
          placeholder="Search by name or email"
          className="input-field flex-1"
        />
        <button type="submit" className="btn-primary sm:w-auto">
          Search
        </button>
      </form>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="user-role" className="mb-1 block text-sm font-medium text-slate-700">Role</label>
          <select
            id="user-role"
            value={role}
            onChange={(event) => {
              setPage(1);
              setRole(event.target.value);
            }}
            className="input-field"
          >
            <option value="">Students and employers</option>
            {ROLE_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="user-status" className="mb-1 block text-sm font-medium text-slate-700">Account status</label>
          <select
            id="user-status"
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
            className="input-field"
          >
            <option value="">All statuses</option>
            {USER_STATUS_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>
      </div>

      {data && !current.error && (
        <p className="mt-4 text-sm text-slate-500" aria-live="polite">
          {data.pagination.total} {data.pagination.total === 1 ? "user" : "users"}
        </p>
      )}
      <div className="mt-4">{body}</div>

      {data && !current.error && data.pagination.totalPages > 1 && (
        <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} disabled={!current} />
      )}
    </AdminLayout>
  );
}