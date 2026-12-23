import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AdminLayout from "../components/AdminLayout.jsx";
import CompanyLogo from "../components/CompanyLogo.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import ListingStatusBadge from "../components/ListingStatusBadge.jsx";
import PublicationBadge from "../components/PublicationBadge.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import VerificationBadge from "../components/VerificationBadge.jsx";
import { getAdminListing, moderateListing } from "../services/adminModerationService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { ACTIONS, MODERATION_KINDS, REASON_MAX, actionsFor, validateOptionalReason, validateReason } from "../utils/adminModeration.js";
import { formatDate } from "../utils/profile.js";

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-slate-800">{children || "-"}</dd>
    </div>
  );
}

const asText = (value) => (value === undefined || value === null ? "" : String(value));

// /admin/moderation/jobs/:id and /admin/moderation/internships/:id: one listing, with the buttons that approve, reject or close it.
export default function AdminListingDetails({ kind }) {
  const config = MODERATION_KINDS[kind];
  const { id } = useParams();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }
  const [pending, setPending] = useState(""); // the action being saved, or ""
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState(null); // "approve" | "reject" | "close" | null
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const savingRef = useRef(false); // stops a double click from sending two decisions

  const requestKey = JSON.stringify([kind, id, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    getAdminListing(kind, id, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey, kind, id]);

  const current = result !== null && result.key === requestKey ? result : null;
  const item = current?.data?.[kind] ?? null;

  const open = (action) => {
    setActionError("");
    setReasonError("");
    setReason("");
    setDialog(action);
  };
  const close = () => {
    if (pending) return;
    setDialog(null);
    setActionError("");
    setReasonError("");
  };

  const confirm = async () => {
    if (savingRef.current || !dialog) return;
    const message = dialog === "reject" ? validateReason(reason) : dialog === "close" ? validateOptionalReason(reason) : "";
    if (message) {
      setReasonError(message);
      return;
    }
    savingRef.current = true;
    setPending(dialog);
    setActionError("");
    setNotice("");
    try {
      const response = await moderateListing(kind, id, dialog, dialog === "approve" ? "" : reason.trim());
      setResult({ key: requestKey, data: { [kind]: response[kind] } });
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
        Loading {config.noun}...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title={`We could not load this ${config.noun}`}>
          {current.error}
        </StatusMessage>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
            Try again
          </button>
          <Link to={config.listPath} className="btn-secondary">
            Back to {config.plural}
          </Link>
        </div>
      </div>
    );
  } else {
    const actions = actionsFor(item.status);
    const expired = item.isExpired === true;
    const skills = Array.isArray(item.requiredSkills) ? item.requiredSkills : [];
    body = (
      <div className="space-y-6">
        {notice && <StatusMessage variant="success">{notice}</StatusMessage>}
        {actionError && !dialog && <StatusMessage variant="error">{actionError}</StatusMessage>}

        <div className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-4">
              <CompanyLogo logo={item.companyLogo} name={item.companyName} size="h-14 w-14" />
              <div className="min-w-0">
                <h2 className="break-words text-xl font-bold text-navy">{item.title}</h2>
                <p className="break-words text-sm text-slate-600">{item.companyName}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ListingStatusBadge status={item.status} />
              <PublicationBadge published={item.isPublished} />
            </div>
          </div>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Submitted">{formatDate(item.submittedAt ?? item.createdAt)}</Field>
            <Field label="Application deadline">{item.applicationDeadline ? formatDate(item.applicationDeadline) : ""}</Field>
            <Field label="Location">{item.location}</Field>
            <Field label="Work mode">{item.workMode}</Field>
            <Field label={kind === "job" ? "Employment type" : "Internship type"}>{kind === "job" ? item.employmentType : item.internshipType}</Field>
            <Field label="Applications received">{asText(item.applicationCount ?? 0)}</Field>
          </dl>
          {skills.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Skills</p>
              <p className="mt-1 break-words text-slate-700">{skills.join(", ")}</p>
            </div>
          )}
          {item.description && (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Description</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">{item.description}</p>
            </div>
          )}
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-navy">Employer</h3>
          {item.employer ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link to={`/admin/users/${item.employer.id}`} className="break-words font-semibold text-brand hover:underline">
                {item.employer.fullName}
              </Link>
              <span className="break-all text-sm text-slate-600">{item.employer.email}</span>
              {item.employer.companyVerificationStatus && <VerificationBadge status={item.employer.companyVerificationStatus} />}
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-600">This {config.noun} was added by an admin.</p>
          )}
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-navy">Review</h3>
          {item.reviewedAt ? (
            <p className="mt-2 text-sm text-slate-600">
              Last decision on {formatDate(item.reviewedAt)}
              {item.reviewedBy ? ` by ${item.reviewedBy.fullName}` : ""}.
            </p>
          ) : (
            <p className="mt-2 text-sm text-slate-600">This {config.noun} has not been reviewed yet.</p>
          )}
          {item.moderationNote && (item.status === "rejected" || item.status === "closed") && (
            <div className="mt-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
              <p className="font-semibold">{item.status === "rejected" ? "Reason shown to the employer" : "Note shown to the employer"}</p>
              <p className="mt-1 whitespace-pre-wrap break-words">{item.moderationNote}</p>
            </div>
          )}
          {expired && actions.includes("approve") && (
            <p className="mt-3 text-sm text-amber-800">The application deadline has passed. The employer must set a new deadline before this {config.noun} can be approved.</p>
          )}
          {actions.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-3">
              {actions.map((action) => (
                <button
                  key={action}
                  type="button"
                  disabled={pending !== "" || (action === "approve" && expired)}
                  onClick={() => open(action)}
                  className={ACTIONS[action].className}
                >
                  {ACTIONS[action].label}
                </button>
              ))}
            </div>
          ) : null}
          <p className="mt-4 text-xs text-slate-500">Nothing is deleted. Rejected and closed {config.plural} are hidden from the public and cannot receive new applications.</p>
        </div>
      </div>
    );
  }

  const action = ACTIONS[dialog] ?? ACTIONS.approve;
  return (
    <AdminLayout
      title={`${config.Noun} details`}
      actions={
        <Link to={config.listPath} className="btn-secondary w-full shrink-0 sm:w-auto">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to {config.plural}
        </Link>
      }
    >
      {body}

      <ConfirmDialog
        open={dialog !== null}
        title={`${action.title} this ${config.noun}?`}
        confirmLabel={action.confirm}
        busy={pending !== ""}
        error={actionError}
        onConfirm={confirm}
        onCancel={close}
      >
        {dialog === "approve" ? (
          <p>
            <strong className="text-navy">{item?.title}</strong> will be approved and published. Students will be able to see it and apply.
          </p>
        ) : (
          <div>
            <p>
              <strong className="text-navy">{item?.title}</strong>{" "}
              {dialog === "reject"
                ? "will be rejected and hidden. The employer will see your reason."
                : "will be closed and hidden. Students can no longer apply. Existing applications are kept."}
            </p>
            <label htmlFor="moderation-reason" className="mt-4 block text-sm font-medium text-slate-700">
              {dialog === "reject" ? "Reason for rejection" : "Note for the employer (optional)"}
            </label>
            <textarea
              id="moderation-reason"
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
        )}
      </ConfirmDialog>
    </AdminLayout>
  );
}