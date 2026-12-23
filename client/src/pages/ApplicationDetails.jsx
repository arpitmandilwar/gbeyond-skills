import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, ExternalLink, MapPin, Timer, Wallet } from "lucide-react";
import ApplicationStatusBadge from "../components/ApplicationStatusBadge.jsx";
import CompanyLogo from "../components/CompanyLogo.jsx";
import DashboardLayout from "../components/DashboardLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import WithdrawControl from "../components/WithdrawControl.jsx";
import useAuth from "../hooks/useAuth.js";
import { SAVED_NOTE } from "../utils/application.js";
import { KINDS } from "../utils/applicationKinds.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { formatDuration, formatStipend } from "../utils/internshipFormat.js";
import { formatDate } from "../utils/profile.js";

function DetailFact({ Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words font-medium text-navy">{children}</dd>
      </div>
    </div>
  );
}

function ApplicationView({ kind, application, onChanged }) {
  const config = KINDS[kind];
  const target = config.target(application);
  const isInternship = kind === "internship";

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <div className="flex items-start gap-4">
          <CompanyLogo logo={target?.companyLogo} name={target?.companyName} size="h-16 w-16" />
          <div className="min-w-0">
            <h2 className="break-words text-xl font-bold text-navy">
              {target ? target.title : `This ${config.noun} is no longer available`}
            </h2>
            {target && <p className="mt-1 text-slate-600">{target.companyName}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <ApplicationStatusBadge status={application.status} />
              {target && !target.isOpen && (
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {isInternship ? "Internship closed" : "Job closed"}
                </span>
              )}
            </div>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          {target && (
            <DetailFact Icon={MapPin} label="Location">
              {target.location} · {target.workMode}
            </DetailFact>
          )}
          {isInternship && target && (
            <DetailFact Icon={Timer} label="Duration">
              {formatDuration(target)} · {target.internshipType}
            </DetailFact>
          )}
          {isInternship && target && (
            <DetailFact Icon={Wallet} label="Pay">
              {target.isPaid ? formatStipend(target) || "Paid (the amount has not been shared)" : "Unpaid internship"}
            </DetailFact>
          )}
          <DetailFact Icon={CalendarDays} label="Applied on">
            {formatDate(application.appliedAt)}
          </DetailFact>
          {application.withdrawnAt && (
            <DetailFact Icon={CalendarDays} label="Withdrawn on">
              {formatDate(application.withdrawnAt)}
            </DetailFact>
          )}
        </dl>
      </section>

      <section className="card p-6">
        <h2 className="text-lg font-bold text-navy">Your cover letter</h2>
        <p className="mt-3 whitespace-pre-line break-words text-slate-700">{application.coverLetter}</p>
        {application.resumeUrl && (
          <p className="mt-4 text-sm">
            <a
              href={application.resumeUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex items-center gap-1.5 break-all font-medium text-brand hover:underline"
            >
              Your resume link
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </p>
        )}
      </section>

      <div className="space-y-3">
        <p className="text-xs text-slate-500">{SAVED_NOTE}</p>
        {target?.isOpen && (
          <div className="sm:max-w-md">
            <Link to={config.listingPath(target.slug)} className="btn-secondary w-full">
              {config.viewLabel}
            </Link>
          </div>
        )}
        {application.canWithdraw && (
          <div className="sm:max-w-md">
            <WithdrawControl kind={kind} application={application} onChanged={onChanged} />
          </div>
        )}
      </div>
    </div>
  );
}

// The details of one application. kind: "job" (the default) or "internship".
export default function ApplicationDetails({ kind = "job" }) {
  const config = KINDS[kind];
  const { id = "" } = useParams();
  const { refreshUser } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, application } | { key, notFound } | { key, error }
  const [notice, setNotice] = useState(null);

  const requestKey = JSON.stringify([kind, id, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    KINDS[kind]
      .get(id, controller.signal)
      .then((data) => setResult({ key: requestKey, application: data.application }))
      .catch(async (error) => {
        if (isCanceled(error)) return;
        const code = error.response?.status;
        if (code === 401) {
          await refreshUser();
          return;
        }
        // A malformed ID (400) and someone else's application (404) both look like "not found".
        if (code === 404 || code === 400) setResult({ key: requestKey, notFound: true });
        else setResult({ key: requestKey, error: describeApiError(error) });
      });

    return () => controller.abort();
  }, [requestKey, kind, id, refreshUser]);

  const current = result !== null && result.key === requestKey ? result : null;

  const handleChanged = (change) => {
    setNotice(change);
    setRetryCount((count) => count + 1);
  };

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading application...
      </div>
    );
  } else if (current.notFound) {
    body = (
      <EmptyState title="Application not found" message="It may not exist, or it may belong to another account.">
        <Link to={config.listPath} className="btn-primary">
          Back to My Applications
        </Link>
      </EmptyState>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load this application">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else {
    body = <ApplicationView kind={kind} application={current.application} onChanged={handleChanged} />;
  }

  return (
    <DashboardLayout
      eyebrow="Student account"
      title={kind === "internship" ? "Internship application" : "Application details"}
      actions={
        <Link to={config.listPath} className="btn-secondary w-full shrink-0 sm:w-auto">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          My Applications
        </Link>
      }
    >
      {notice && (
        <div className="mb-6">
          <StatusMessage variant={notice.type}>{notice.text}</StatusMessage>
        </div>
      )}
      {body}
    </DashboardLayout>
  );
}