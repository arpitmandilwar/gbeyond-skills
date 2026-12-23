import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AdminLayout from "../components/AdminLayout.jsx";
import ApplicationStatusBadge from "../components/ApplicationStatusBadge.jsx";
import ListingStatusBadge from "../components/ListingStatusBadge.jsx";
import PublicationBadge from "../components/PublicationBadge.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { getAdminApplication } from "../services/adminModerationService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { MODERATION_KINDS, readKind } from "../utils/adminModeration.js";
import { formatDate } from "../utils/profile.js";

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-slate-800">{children || "-"}</dd>
    </div>
  );
}

// /admin/applications/:type/:id: one application, read only. The cover letter and resume stay private.
export default function AdminApplicationDetails() {
  const params = useParams();
  const type = readKind(params.type); // only "job" or "internship" is ever sent to the server
  const id = params.id;
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }

  const requestKey = JSON.stringify([type, id, retryCount]);

  useEffect(() => {
    if (!type) return undefined;
    const controller = new AbortController();
    getAdminApplication(type, id, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey, type, id]);

  const current = result !== null && result.key === requestKey ? result : null;
  const application = current?.data?.application ?? null;

  let body;
  if (!type) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="This address is not valid">
          Applications are either job applications or internship applications.
        </StatusMessage>
        <Link to="/admin/applications" className="btn-secondary">
          Back to applications
        </Link>
      </div>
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
          <Link to="/admin/applications" className="btn-secondary">
            Back to applications
          </Link>
        </div>
      </div>
    );
  } else {
    const { applicant, opportunity, employer } = application;
    body = (
      <div className="space-y-6">
        <div className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="break-words text-xl font-bold text-navy">{applicant?.fullName ?? "Unknown applicant"}</h2>
              <p className="text-sm text-slate-600">{type === "job" ? "Job application" : "Internship application"}</p>
            </div>
            <ApplicationStatusBadge status={application.status} />
          </div>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Applied">{formatDate(application.appliedAt)}</Field>
            <Field label="Last updated">{application.updatedAt ? formatDate(application.updatedAt) : ""}</Field>
            {application.withdrawnAt && <Field label="Withdrawn on">{formatDate(application.withdrawnAt)}</Field>}
          </dl>
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-navy">Applicant</h3>
          {applicant ? (
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <Link to={`/admin/users/${applicant.id}`} className="font-semibold text-brand hover:underline">
                  {applicant.fullName}
                </Link>
              </Field>
              <Field label="Email"><span className="break-all">{applicant.email}</span></Field>
              <Field label="College">{applicant.college}</Field>
              <Field label="Degree">{applicant.degree}</Field>
              <Field label="Graduation year">{applicant.graduationYear ? String(applicant.graduationYear) : ""}</Field>
            </dl>
          ) : (
            <p className="mt-3 text-sm text-slate-600">The applicant account no longer exists.</p>
          )}
          <p className="mt-4 text-xs text-slate-500">The cover letter and resume are private to the student and the employer, so they are not shown here.</p>
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-navy">{type === "job" ? "Job" : "Internship"}</h3>
          {opportunity ? (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link to={MODERATION_KINDS[type].detailPath(opportunity.id)} className="break-words font-semibold text-brand hover:underline">
                  {opportunity.title}
                </Link>
                <ListingStatusBadge status={opportunity.status} />
                <PublicationBadge published={opportunity.isPublished} />
              </div>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Company">{opportunity.companyName}</Field>
                <Field label="Location">{opportunity.location}</Field>
                <Field label="Application deadline">{opportunity.applicationDeadline ? formatDate(opportunity.applicationDeadline) : ""}</Field>
                <Field label="Employer">
                  {employer ? (
                    <Link to={`/admin/users/${employer.id}`} className="text-brand hover:underline">
                      {employer.fullName}
                    </Link>
                  ) : (
                    ""
                  )}
                </Field>
              </dl>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-600">This listing no longer exists.</p>
          )}
        </div>

        <p className="text-sm text-slate-500">This is a read-only view. Only the employer can shortlist or reject an application, and only the student can withdraw it.</p>
      </div>
    );
  }

  return (
    <AdminLayout
      title="Application details"
      actions={
        <Link to="/admin/applications" className="btn-secondary w-full shrink-0 sm:w-auto">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to applications
        </Link>
      }
    >
      {body}
    </AdminLayout>
  );
}