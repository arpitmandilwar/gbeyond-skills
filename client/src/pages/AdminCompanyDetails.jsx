import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AdminLayout from "../components/AdminLayout.jsx";
import CompanyLogo from "../components/CompanyLogo.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import UserStatusBadge from "../components/UserStatusBadge.jsx";
import VerificationBadge from "../components/VerificationBadge.jsx";
import { getCompany, updateCompanyVerification } from "../services/adminManagementService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { REASON_MAX, validateReason } from "../utils/adminManagement.js";
import { isSafeLink } from "../utils/employerApplications.js";
import { formatDate } from "../utils/profile.js";

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-slate-800">{children || "-"}</dd>
    </div>
  );
}

const DIALOGS = {
  approved: { title: "Approve this company?", confirm: "Approve company" },
  rejected: { title: "Reject this company?", confirm: "Reject company" },
  pending: { title: "Move this company back to pending?", confirm: "Move to pending" },
};

// /admin/companies/:id: one company, with the buttons that approve, reject or reset its verification.
export default function AdminCompanyDetails() {
  const { id } = useParams();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }
  const [pending, setPending] = useState(""); // the status being saved, or ""
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState(null); // "approved" | "rejected" | "pending" | null
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const savingRef = useRef(false); // stops a double click from sending two decisions

  const requestKey = JSON.stringify([id, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    getCompany(id, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey, id]);

  const current = result !== null && result.key === requestKey ? result : null;
  const company = current?.data?.company ?? null;

  const open = (status) => {
    setActionError("");
    setReasonError("");
    setReason(status === "rejected" && company?.verificationStatus === "rejected" ? company.verificationReason : "");
    setDialog(status);
  };
  const close = () => {
    if (pending) return;
    setDialog(null);
    setActionError("");
    setReasonError("");
  };

  const confirm = async () => {
    if (savingRef.current || !dialog) return;
    if (dialog === "rejected") {
      const message = validateReason(reason);
      if (message) {
        setReasonError(message);
        return;
      }
    }
    savingRef.current = true;
    setPending(dialog);
    setActionError("");
    setNotice("");
    try {
      const response = await updateCompanyVerification(id, dialog, dialog === "rejected" ? reason.trim() : "");
      setResult({ key: requestKey, data: { company: response.company } });
      setNotice(response.message);
      setDialog(null);
    } catch (error) {
      setActionError(describeApiError(error));
    } finally {
      savingRef.current = false;
      setPending("");
    }
  };

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading company...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load this company">
          {current.error}
        </StatusMessage>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
            Try again
          </button>
          <Link to="/admin/companies" className="btn-secondary">
            Back to companies
          </Link>
        </div>
      </div>
    );
  } else {
    const status = company.verificationStatus;
    body = (
      <div className="space-y-6">
        {notice && <StatusMessage variant="success">{notice}</StatusMessage>}
        {actionError && !dialog && <StatusMessage variant="error">{actionError}</StatusMessage>}

        <div className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-4">
              <CompanyLogo logo={company.logo} name={company.companyName} size="h-14 w-14" />
              <div className="min-w-0">
                <h2 className="break-words text-xl font-bold text-navy">{company.companyName}</h2>
                {company.location && <p className="break-words text-sm text-slate-600">{company.location}</p>}
              </div>
            </div>
            <VerificationBadge status={status} />
          </div>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Registered">{formatDate(company.createdAt)}</Field>
            <Field label="Industry">{company.industry}</Field>
            <Field label="Company size">{company.companySize}</Field>
            <Field label="Website">
              {isSafeLink(company.website) ? (
                <a href={company.website} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-brand hover:underline">
                  {company.website}
                </a>
              ) : (
                company.website
              )}
            </Field>
            <Field label="Contact email">{company.contactEmail}</Field>
            <Field label="Contact phone">{company.contactPhone}</Field>
            <Field label="Jobs posted">{String(company.totalJobs)}</Field>
            <Field label="Internships posted">{String(company.totalInternships)}</Field>
          </dl>
          {company.description && (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">About</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">{company.description}</p>
            </div>
          )}
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-navy">Owner</h3>
          {company.owner ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link to={`/admin/users/${company.owner.id}`} className="break-words font-semibold text-brand hover:underline">
                {company.owner.fullName}
              </Link>
              <span className="break-all text-sm text-slate-600">{company.owner.email}</span>
              {company.ownerStatus && <UserStatusBadge status={company.ownerStatus} />}
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-600">The owner account no longer exists.</p>
          )}
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-navy">Verification</h3>
          {company.verificationReviewedAt ? (
            <p className="mt-2 text-sm text-slate-600">
              Last decision on {formatDate(company.verificationReviewedAt)}
              {company.reviewedBy ? ` by ${company.reviewedBy.fullName}` : ""}.
            </p>
          ) : (
            <p className="mt-2 text-sm text-slate-600">This company has not been reviewed yet.</p>
          )}
          {status === "rejected" && (
            <div className="mt-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
              <p className="font-semibold">Reason shown to the employer</p>
              <p className="mt-1 whitespace-pre-wrap break-words">{company.verificationReason || "No reason was given."}</p>
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            {status !== "approved" && (
              <button type="button" disabled={pending !== ""} onClick={() => open("approved")} className="btn-primary">
                Approve
              </button>
            )}
            <button type="button" disabled={pending !== ""} onClick={() => open("rejected")} className="btn-secondary">
              {status === "rejected" ? "Change reason" : "Reject"}
            </button>
            {status !== "pending" && (
              <button type="button" disabled={pending !== ""} onClick={() => open("pending")} className="btn-secondary">
                Move to pending
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const config = DIALOGS[dialog] ?? DIALOGS.approved;
  return (
    <AdminLayout
      title="Company details"
      actions={
        <Link to="/admin/companies" className="btn-secondary w-full shrink-0 sm:w-auto">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to companies
        </Link>
      }
    >
      {body}

      <ConfirmDialog
        open={dialog !== null}
        title={config.title}
        confirmLabel={config.confirm}
        busy={pending !== ""}
        error={actionError}
        onConfirm={confirm}
        onCancel={close}
      >
        {dialog === "rejected" ? (
          <div>
            <p>
              <strong className="text-navy">{company?.companyName}</strong> will be marked as rejected. The employer will see your reason.
            </p>
            <label htmlFor="rejection-reason" className="mt-4 block text-sm font-medium text-slate-700">
              Reason for rejection
            </label>
            <textarea
              id="rejection-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={REASON_MAX}
              rows={4}
              aria-invalid={reasonError ? "true" : undefined}
              className="input-field mt-1"
            />
            {reasonError && <p className="mt-1 text-sm text-red-600">{reasonError}</p>}
            <p className="mt-1 text-xs text-slate-500">{reason.trim().length}/{REASON_MAX}</p>
          </div>
        ) : dialog === "pending" ? (
          <p>
            <strong className="text-navy">{company?.companyName}</strong> will go back to waiting for review, and any rejection reason is cleared.
          </p>
        ) : (
          <p>
            <strong className="text-navy">{company?.companyName}</strong> will be marked as approved. The employer sees the new status on their dashboard.
          </p>
        )}
      </ConfirmDialog>
    </AdminLayout>
  );
}