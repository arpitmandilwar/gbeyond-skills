import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AdminLayout from "../components/AdminLayout.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import UserStatusBadge from "../components/UserStatusBadge.jsx";
import VerificationBadge from "../components/VerificationBadge.jsx";
import { getUser, updateUserStatus } from "../services/adminManagementService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { ROLE_LABEL } from "../utils/adminManagement.js";
import { formatDate } from "../utils/profile.js";

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-slate-800">{children || "-"}</dd>
    </div>
  );
}

// /admin/users/:id: one account, with the button that activates or deactivates it.
export default function AdminUserDetails() {
  const { id } = useParams();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } | { key, error }
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState(false); // the deactivate dialog
  const savingRef = useRef(false); // stops a double click from sending two changes

  const requestKey = JSON.stringify([id, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    getUser(id, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey, id]);

  const current = result !== null && result.key === requestKey ? result : null;
  const user = current?.data?.user ?? null;

  const changeStatus = async (status) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setPending(true);
    setActionError("");
    setNotice("");
    try {
      const response = await updateUserStatus(id, status);
      setResult({ key: requestKey, data: { user: response.user } });
      setNotice(response.message);
      setConfirm(false);
    } catch (error) {
      setActionError(describeApiError(error));
    } finally {
      savingRef.current = false;
      setPending(false);
    }
  };

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading account...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load this account">
          {current.error}
        </StatusMessage>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
            Try again
          </button>
          <Link to="/admin/users" className="btn-secondary">
            Back to users
          </Link>
        </div>
      </div>
    );
  } else {
    const active = user.status === "active";
    body = (
      <div className="space-y-6">
        {notice && <StatusMessage variant="success">{notice}</StatusMessage>}
        {actionError && !confirm && <StatusMessage variant="error">{actionError}</StatusMessage>}

        <div className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="break-words text-xl font-bold text-navy">{user.fullName}</h2>
              <p className="break-all text-sm text-slate-600">{user.email}</p>
            </div>
            <UserStatusBadge status={user.status} />
          </div>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Role">{ROLE_LABEL[user.role] ?? user.role}</Field>
            <Field label="Registered">{formatDate(user.createdAt)}</Field>
            <Field label="Mobile number">{user.phone}</Field>
            {user.deactivatedAt && <Field label="Deactivated on">{formatDate(user.deactivatedAt)}</Field>}
          </dl>
        </div>

        {user.role === "student" ? (
          <div className="card p-6">
            <h3 className="font-bold text-navy">Student</h3>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="College">{user.college}</Field>
              <Field label="Degree">{user.degree}</Field>
              <Field label="Graduation year">{user.graduationYear ? String(user.graduationYear) : ""}</Field>
              <Field label="Skills">{user.skills?.length ? user.skills.join(", ") : ""}</Field>
              <Field label="Job applications">{String(user.jobApplications ?? 0)}</Field>
              <Field label="Internship applications">{String(user.internshipApplications ?? 0)}</Field>
            </dl>
          </div>
        ) : (
          <div className="card p-6">
            <h3 className="font-bold text-navy">Company</h3>
            {user.company ? (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link to={`/admin/companies/${user.company.id}`} className="break-words font-semibold text-brand hover:underline">
                  {user.company.companyName}
                </Link>
                <VerificationBadge status={user.company.verificationStatus} />
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-600">This employer has no company profile yet.</p>
            )}
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Jobs posted">{String(user.jobsPosted ?? 0)}</Field>
              <Field label="Internships posted">{String(user.internshipsPosted ?? 0)}</Field>
            </dl>
          </div>
        )}

        <div className="card p-6">
          <h3 className="font-bold text-navy">Account access</h3>
          <p className="mt-2 text-sm text-slate-600">
            {active
              ? "Deactivating stops this person from logging in. Their data, listings and applications are kept."
              : "This account is deactivated. Reactivating lets the person log in again."}
          </p>
          <div className="mt-4">
            {active ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setActionError("");
                  setConfirm(true);
                }}
                className="btn-secondary"
              >
                Deactivate account
              </button>
            ) : (
              <button type="button" disabled={pending} onClick={() => changeStatus("active")} className="btn-primary">
                {pending ? "Saving..." : "Reactivate account"}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminLayout
      title="Account details"
      actions={
        <Link to="/admin/users" className="btn-secondary w-full shrink-0 sm:w-auto">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to users
        </Link>
      }
    >
      {body}

      <ConfirmDialog
        open={confirm}
        title="Deactivate this account?"
        confirmLabel="Deactivate account"
        busy={pending}
        error={actionError}
        onConfirm={() => changeStatus("inactive")}
        onCancel={() => {
          if (!pending) {
            setConfirm(false);
            setActionError("");
          }
        }}
      >
        <p>
          <strong className="text-navy">{user?.fullName}</strong> will be logged out and will not be able to log in until you reactivate the account. Nothing is deleted.
        </p>
      </ConfirmDialog>
    </AdminLayout>
  );
}