import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, CheckCircle2, Clock, UserCheck, UserX, Users, XCircle } from "lucide-react";
import StatusMessage from "./StatusMessage.jsx";
import { getManagementStats } from "../services/adminManagementService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";

const cardIcon = "inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand";

// Real user and company numbers, with links to the two management pages. Used on the admin dashboard.
export default function AdminManagementOverview() {
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }
  const requestKey = JSON.stringify([retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    getManagementStats(controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey]);

  const current = result !== null && result.key === requestKey ? result : null;

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-6 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading account and company numbers...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load the account and company numbers">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else {
    const stats = current.data.stats;
    const cards = [
      { label: "Total students", value: stats.totalStudents, Icon: Users },
      { label: "Total employers", value: stats.totalEmployers, Icon: Building2 },
      { label: "Total companies", value: stats.totalCompanies, Icon: Building2 },
      { label: "Pending verifications", value: stats.pendingCompanies, Icon: Clock },
      { label: "Approved companies", value: stats.approvedCompanies, Icon: CheckCircle2 },
      { label: "Rejected companies", value: stats.rejectedCompanies, Icon: XCircle },
      { label: "Active accounts", value: stats.activeAccounts, Icon: UserCheck },
      { label: "Inactive accounts", value: stats.inactiveAccounts, Icon: UserX },
    ];
    body = (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, Icon }) => (
          <div key={label} className="card p-5">
            <span className={cardIcon}>
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-4 text-3xl font-extrabold text-navy">{value}</p>
            <p className="mt-1 text-sm text-slate-600">{label}</p>
          </div>
        ))}
      </div>
    );
  }

  return (
    <section aria-labelledby="management-heading" className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="management-heading" className="text-lg font-bold text-navy">
          Users and companies
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link to="/admin/users" className="btn-secondary">
            <Users className="h-4 w-4" aria-hidden="true" />
            Manage users
          </Link>
          <Link to="/admin/companies" className="btn-secondary">
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Manage companies
          </Link>
        </div>
      </div>
      <div className="mt-4">{body}</div>
    </section>
  );
}