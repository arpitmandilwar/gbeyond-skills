import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import ApplicationStatusBadge from "../components/ApplicationStatusBadge.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import EmployerLayout from "../components/EmployerLayout.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { getEmployerApplication, updateApplicationStatus } from "../services/employerApplicationService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { ACTIONS, TYPES, isSafeLink, readType } from "../utils/employerApplications.js";
import { formatDate } from "../utils/profile.js";

// /employer/applications/:type/:id: one application, with the buttons that change its status.
export default function EmployerApplicationDetails() {
  const params = useParams();
  const type = readType(params.type);
  const id = params.id;
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }
  const [pending, setPending] = useState(""); // the status being saved, or ""
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmReject, setConfirmReject] = useState(false);
  const savingRef = useRef(false); // stops a double click from sending two changes

  const requestKey = JSON.stringify([type, id, retryCount]);

  useEffect(() => {
    if (!type) return undefined;
    const controller = new AbortController();
    getEmployerApplication(type, id, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey, type, id]);

  const current = result !== null && result.key === requestKey ? result : null;
  const application = current?.data?.application ?? null;
  const backTo = `/employer/applications?type=${type ?? "job"}`;

  const changeStatus = async (status) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setPending(status);
    setActionError("");
    setNotice("");
    try {
      const response = await updateApplicationStatus(type, id, status);
      setResult({ key: requestKey, data: { application: response.application } });
      setNotice(response.message || "Application status updated.");
      setConfirmReject(false);
    } catch (error) {
      setActionError(describeApiError(error));
    } finally {
      savingRef.current = false;
      setPending("");
    }
  };

  let body;
  if (!type) {
    body = (
      <StatusMessage variant="error" title="Application not found">
        This address is not a valid application link.
      </StatusMessage>
    );
  } else if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading application...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load this application">
          {current.error}
        </StatusMessage>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
            Try again
          </button>
          <Link to={backTo} className="btn-secondary">
            Back to applications
          </Link>
        </div>
      </div>
    );
  } else {
    const allowed = application.allowedStatuses;
    const locked = allowed.length === 0;
    body = (
      <div className="space-y-6">
        {notice && <StatusMessage variant="success">{notice}</StatusMessage>}
        {actionError && !confirmReject && <StatusMessage variant="error">{actionError}</StatusMessage>}

        <div className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="break-words text-xl font-bold text-navy">{application.applicant.fullName}</h2>
              {application.applicant.email && (
                <a href={`mailto:${application.applicant.email}`} className="break-all text-sm font-medium text-brand hover:underline">
                  {application.applicant.email}
                </a>
              )}
            </div>
            <ApplicationStatusBadge status={application.status} />
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {TYPES[type].singular === "job" ? "Job" : "Internship"}
              </dt>
              <dd className="mt-1 break-words text-slate-800">{application.opportunity?.title ?? "Listing removed"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Company</dt>
              <dd className="mt-1 break-words text-slate-800">{application.opportunity?.companyName || "-"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Applied on</dt>
              <dd className="mt-1 text-slate-800">{formatDate(application.appliedAt)}</dd>
            </div>
            {application.withdrawnAt && (
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Withdrawn on</dt>
                <dd className="mt-1 text-slate-800">{formatDate(application.withdrawnAt)}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-navy">Cover letter</h3>
          <p className="mt-3 whitespace-pre-wrap break-words text-slate-700">{application.coverLetter}</p>
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-navy">Resume</h3>
          {isSafeLink(application.resumeUrl) ? (
            <a
              href={application.resumeUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mt-3 inline-flex items-center gap-2 break-all text-sm font-semibold text-brand hover:underline"
            >
              Open resume link
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <p className="mt-3 text-sm text-slate-600">The student did not add a resume link.</p>
          )}
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-navy">Update status</h3>
          {locked ? (
            <p className="mt-3 text-sm text-slate-600">
              {application.status === "withdrawn"
                ? "The student withdrew this application, so its status can no longer be changed."
                : "This application's status cannot be changed."}
            </p>
          ) : (
            <>
              <p className="mt-2 text-sm text-slate-600">The student sees the new status in My Applications.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {allowed.map((status) => {
                  const action = ACTIONS[status];
                  if (!action) return null;
                  return (
                    <button
                      key={status}
                      type="button"
                      disabled={pending !== ""}
                      onClick={() => {
                        setActionError("");
                        if (status === "rejected") setConfirmReject(true);
                        else changeStatus(status);
                      }}
                      className={action.className}
                    >
                      {pending === status ? "Saving..." : action.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <EmployerLayout
      eyebrow="Applications"
      title="Application details"
      actions={
        <Link to={backTo} className="btn-secondary w-full shrink-0 sm:w-auto">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to applications
        </Link>
      }
    >
      {body}

      <ConfirmDialog
        open={confirmReject}
        title="Reject this application?"
        confirmLabel="Reject application"
        busy={pending === "rejected"}
        error={actionError}
        onConfirm={() => changeStatus("rejected")}
        onCancel={() => {
          if (pending === "") {
            setConfirmReject(false);
            setActionError("");
          }
        }}
      >
        <p>
          <strong className="text-navy">{application?.applicant.fullName}</strong> will see that the application was rejected. You can reopen it later by marking it under review.
        </p>
      </ConfirmDialog>
    </EmployerLayout>
  );
}