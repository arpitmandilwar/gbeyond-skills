import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, CheckCircle2, ClipboardList, Clock, GraduationCap, Lock, XCircle } from "lucide-react";
import StatusMessage from "./StatusMessage.jsx";
import { getModerationStats } from "../services/adminModerationService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";

const cardIcon = "inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand";

// Real moderation and application numbers, with links to the moderation pages. Used on the admin dashboard.
export default function AdminModerationOverview() {
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }
  const requestKey = JSON.stringify([retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    getModerationStats(controller.signal)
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
        Loading moderation numbers...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load the moderation numbers">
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
      { label: "Pending job approvals", value: stats.pendingJobs, Icon: Clock },
      { label: "Pending internship approvals", value: stats.pendingInternships, Icon: Clock },
      { label: "Job applications", value: stats.totalJobApplications, Icon: ClipboardList },
      { label: "Internship applications", value: stats.totalInternshipApplications, Icon: ClipboardList },
      { label: "Approved opportunities", value: stats.approvedOpportunities, Icon: CheckCircle2 },
      { label: "Rejected opportunities", value: stats.rejectedOpportunities, Icon: XCircle },
      { label: "Closed opportunities", value: stats.closedOpportunities, Icon: Lock },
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
    <section aria-labelledby="moderation-heading" className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="moderation-heading" className="text-lg font-bold text-navy">
          Moderation
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link to="/admin/jobs" className="btn-secondary">
            <Briefcase className="h-4 w-4" aria-hidden="true" />
            Review jobs
          </Link>
          <Link to="/admin/internships" className="btn-secondary">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            Review internships
          </Link>
          <Link to="/admin/applications" className="btn-secondary">
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            View applications
          </Link>
        </div>
      </div>
      <div className="mt-4">{body}</div>
    </section>
  );
}