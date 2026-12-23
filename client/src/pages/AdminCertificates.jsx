import { useEffect, useState } from "react";
import AdminLayout from "../components/AdminLayout.jsx";
import CertificateStatusBadge from "../components/CertificateStatusBadge.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Pagination from "../components/Pagination.jsx";
import SearchInput from "../components/SearchInput.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { listAdminCertificates, revokeCertificate } from "../services/adminCertificateService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { formatDate } from "../utils/profile.js";

const PAGE_SIZE = 10;
const REASON_MIN = 5;
const REASON_MAX = 500;
const STATUSES = [
  { value: "all", label: "All" },
  { value: "issued", label: "Valid" },
  { value: "revoked", label: "Revoked" },
];

function CertificateRow({ certificate, busy, onRevoke }) {
  const revoked = certificate.status === "revoked";
  return (
    <li className="card p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="break-words text-base font-bold text-navy">{certificate.courseTitle}</h2>
            <CertificateStatusBadge status={certificate.status} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {certificate.studentName} · Issued {formatDate(certificate.issuedAt)}
          </p>
          <p className="mt-1 break-all text-xs text-slate-500">Certificate ID: {certificate.certificateId}</p>
          {revoked && (
            <p className="mt-2 break-words rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
              Revoked on {formatDate(certificate.revokedAt)}. Reason: {certificate.revokedReason || "Not recorded"}
            </p>
          )}
        </div>
        {!revoked && (
          <button
            type="button"
            onClick={() => onRevoke(certificate)}
            disabled={busy}
            className="btn-secondary shrink-0 text-red-700 disabled:opacity-60"
          >
            Revoke
          </button>
        )}
      </div>
    </li>
  );
}

export default function AdminCertificates() {
  const { refreshUser } = useAuth();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } or { key, error }

  const [notice, setNotice] = useState("");
  const [toRevoke, setToRevoke] = useState(null);
  const [reason, setReason] = useState("");
  const [revoking, setRevoking] = useState(false);
  const [revokeError, setRevokeError] = useState("");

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

    listAdminCertificates(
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
  const certificates = data?.certificates ?? [];
  const hasFilters = searchInput.trim() !== "" || status !== "all";

  const reload = () => setRetryCount((count) => count + 1);
  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("all");
    setPage(1);
  };

  const askRevoke = (certificate) => {
    setRevokeError("");
    setReason("");
    setToRevoke(certificate);
  };

  const cancelRevoke = () => {
    if (revoking) return;
    setToRevoke(null);
    setRevokeError("");
  };

  const confirmRevoke = async () => {
    if (!toRevoke || revoking) return;
    const cleaned = reason.trim().replace(/\s+/g, " ");
    if (cleaned.length < REASON_MIN) {
      setRevokeError(`Please give a reason of at least ${REASON_MIN} characters.`);
      return;
    }
    setRevoking(true);
    setRevokeError("");
    try {
      await revokeCertificate(toRevoke.certificateId, cleaned);
      setNotice(`Certificate ${toRevoke.certificateId} was revoked.`);
      setToRevoke(null);
      reload();
    } catch (failure) {
      if (failure.response?.status === 401) {
        await refreshUser();
        return;
      }
      setRevokeError(describeApiError(failure));
    } finally {
      setRevoking(false);
    }
  };

  let statusText = "Loading certificates...";
  if (error) statusText = "";
  else if (data && loading) statusText = "Updating results...";
  else if (data) {
    const { total, page: current, limit } = data.pagination;
    statusText =
      certificates.length > 0
        ? `Showing ${(current - 1) * limit + 1}–${Math.min(current * limit, total)} of ${total} certificates`
        : "No certificates match your filters";
  }

  return (
    <AdminLayout
      title="Certificates"
      subtitle="Certificates are issued automatically when a student completes a course. You can check them and revoke one if needed."
    >
      {notice && (
        <div className="mb-6">
          <StatusMessage variant="success">{notice}</StatusMessage>
        </div>
      )}

      {data && !error && (
        <dl className="mb-6 grid grid-cols-2 gap-4 sm:max-w-md">
          <div className="card p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Valid</dt>
            <dd className="mt-1 text-2xl font-extrabold text-navy">{data.totals.issued}</dd>
          </div>
          <div className="card p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Revoked</dt>
            <dd className="mt-1 text-2xl font-extrabold text-navy">{data.totals.revoked}</dd>
          </div>
        </dl>
      )}

      <div className="space-y-4">
        <SearchInput
          id="admin-certificate-search"
          label="Search"
          value={searchInput}
          onChange={setSearchInput}
          placeholder="Certificate ID, student name or course"
        />

        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {STATUSES.map((item) => (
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
            </button>
          ))}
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
            <StatusMessage variant="error" title="We could not load the certificates">
              {error}
            </StatusMessage>
            <button type="button" onClick={reload} className="btn-primary">
              Try again
            </button>
          </div>
        ) : !data ? (
          <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
            <span
              className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand"
              aria-hidden="true"
            />
            Loading certificates...
          </div>
        ) : certificates.length > 0 ? (
          <ul aria-busy={loading} className={`space-y-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {certificates.map((certificate) => (
              <CertificateRow
                key={certificate.id}
                certificate={certificate}
                busy={loading || revoking}
                onRevoke={askRevoke}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No certificates found"
            message={
              hasFilters
                ? "No certificate matches these filters. Try different words or reset the filters."
                : "No certificate has been issued yet. They appear here when students complete courses."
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
            ) : null}
          </EmptyState>
        )}
      </div>

      {data && !error && (
        <Pagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          onChange={setPage}
          disabled={loading}
        />
      )}

      <ConfirmDialog
        open={Boolean(toRevoke)}
        title="Revoke this certificate?"
        confirmLabel="Revoke certificate"
        busy={revoking}
        error={revokeError}
        onConfirm={confirmRevoke}
        onCancel={cancelRevoke}
      >
        <p>
          <strong className="text-navy">{toRevoke?.certificateId}</strong> ({toRevoke?.studentName}) will show as
          revoked on the public verification page, and the student will no longer be able to download it.
        </p>
        <label htmlFor="revoke-reason" className="mt-4 block text-sm font-medium text-navy">
          Reason (required)
        </label>
        <textarea
          id="revoke-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={REASON_MAX}
          rows={3}
          disabled={revoking}
          className="input-field mt-1 w-full"
        />
        <p className="mt-1 text-xs text-slate-500">
          {reason.length}/{REASON_MAX}. The reason is kept for admins only and is not shown publicly.
        </p>
      </ConfirmDialog>
    </AdminLayout>
  );
}