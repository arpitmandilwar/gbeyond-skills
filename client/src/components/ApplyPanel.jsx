import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import ApplicationStatusBadge from "./ApplicationStatusBadge.jsx";
import StatusMessage from "./StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { COVER_LETTER_MAX, SAVED_NOTE, validateApplicationForm } from "../utils/application.js";
import { KINDS } from "../utils/applicationKinds.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { formatDate } from "../utils/profile.js";

const labelClass = "block text-sm font-medium text-slate-700";
const errorClass = "mt-1 text-sm text-red-700";

function StudentApply({ kind, item }) {
  const config = KINDS[kind];
  const { user, refreshUser } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [lookup, setLookup] = useState(null); // { key, application } or { key, error }
  const [submittedApp, setSubmittedApp] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ coverLetter: "", resumeUrl: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null); // { type, text }
  const submittingRef = useRef(false); // blocks a second submit before React re-renders

  const lookupKey = JSON.stringify([kind, item.id, user.id, retryCount]);

  // Has this student already applied? The backend answers from the logged-in user's own records.
  useEffect(() => {
    const controller = new AbortController();

    KINDS[kind]
      .findOwn(item.id, controller.signal)
      .then((data) => setLookup({ key: lookupKey, application: data.applications[0] ?? null }))
      .catch(async (error) => {
        if (isCanceled(error)) return;
        if (error.response?.status === 401) {
          await refreshUser(); // the session expired
          return;
        }
        setLookup({ key: lookupKey, error: describeApiError(error) });
      });

    return () => controller.abort();
  }, [lookupKey, kind, item.id, refreshUser]);

  const current = lookup !== null && lookup.key === lookupKey ? lookup : null;
  const application = submittedApp ?? current?.application ?? null;

  const setField = (name) => (event) => {
    setForm((previous) => ({ ...previous, [name]: event.target.value }));
    if (errors[name]) setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const found = validateApplicationForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    submittingRef.current = true;
    setSubmitting(true);
    setMessage(null);

    try {
      const body = { coverLetter: form.coverLetter.trim() };
      if (form.resumeUrl.trim()) body.resumeUrl = form.resumeUrl.trim();
      const data = await config.apply(item.id, body);
      setSubmittedApp(data.application);
      setMessage({ type: "success", text: data.message });
    } catch (error) {
      const code = error.response?.status;
      if (code === 401) {
        await refreshUser();
      } else if (code === 409) {
        // Already applied (for example in another tab). Look it up again and show the real status.
        setRetryCount((count) => count + 1);
        setMessage({ type: "info", text: `You have already applied for this ${config.noun}.` });
      } else if (code === 400 && error.response.data?.errors) {
        const { form: formError, ...fields } = error.response.data.errors;
        setErrors(fields);
        setMessage({ type: "error", text: formError || error.response.data.message });
      } else if (code === 404) {
        setMessage({ type: "error", text: `This ${config.noun} is no longer open for applications.` });
      } else {
        setMessage({ type: "error", text: describeApiError(error) });
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (application) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="font-bold text-navy">{submittedApp ? "Application submitted" : "Already Applied"}</p>
          <ApplicationStatusBadge status={application.status} />
        </div>
        {message && <StatusMessage variant={message.type}>{message.text}</StatusMessage>}
        <p className="text-sm text-slate-600">Applied on {formatDate(application.appliedAt)}</p>
        <Link to={config.detailsPath(application.id)} className="btn-secondary w-full">
          View application
        </Link>
        <p className="text-xs text-slate-500">{SAVED_NOTE}</p>
      </div>
    );
  }

  if (current?.error) {
    return (
      <div className="space-y-3">
        <StatusMessage variant="error">{current.error}</StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-secondary w-full">
          Try again
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={!current}
          className="btn-primary w-full disabled:opacity-60"
        >
          {current ? "Apply Now" : "Checking..."}
        </button>
        {message && <StatusMessage variant={message.type}>{message.text}</StatusMessage>}
      </div>
    );
  }

  const letterLength = form.coverLetter.trim().length;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-label={`${config.noun} application`}>
      <div>
        <label htmlFor="apply-cover-letter" className={labelClass}>
          Cover letter <span className="text-red-600" aria-hidden="true">*</span>
        </label>
        <textarea
          id="apply-cover-letter"
          rows={8}
          value={form.coverLetter}
          onChange={setField("coverLetter")}
          disabled={submitting}
          aria-invalid={Boolean(errors.coverLetter)}
          aria-describedby="apply-cover-letter-help"
          placeholder={config.pitch}
          className="input-field mt-1 resize-y"
        />
        <div id="apply-cover-letter-help" className="mt-1 flex items-start justify-between gap-3 text-xs text-slate-500">
          <span>{errors.coverLetter ? <span className="text-sm text-red-700" role="alert">{errors.coverLetter}</span> : "At least 30 characters."}</span>
          <span className={letterLength > COVER_LETTER_MAX ? "font-semibold text-red-700" : ""}>
            {letterLength} / {COVER_LETTER_MAX}
          </span>
        </div>
      </div>

      <div>
        <label htmlFor="apply-resume-url" className={labelClass}>
          Resume link <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <input
          id="apply-resume-url"
          type="url"
          inputMode="url"
          autoComplete="off"
          value={form.resumeUrl}
          onChange={setField("resumeUrl")}
          disabled={submitting}
          aria-invalid={Boolean(errors.resumeUrl)}
          placeholder="https://drive.google.com/..."
          className="input-field mt-1"
        />
        {errors.resumeUrl ? (
          <p className={errorClass} role="alert">{errors.resumeUrl}</p>
        ) : (
          <p className="mt-1 text-xs text-slate-500">A link to your resume. Make sure anyone with the link can open it.</p>
        )}
      </div>

      {message && <StatusMessage variant={message.type}>{message.text}</StatusMessage>}

      <div className="flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
        <button type="submit" disabled={submitting} aria-busy={submitting} className="btn-primary flex-1 disabled:opacity-60">
          {submitting ? "Submitting..." : "Submit application"}
        </button>
        <button type="button" onClick={() => setOpen(false)} disabled={submitting} className="btn-secondary flex-1">
          Cancel
        </button>
      </div>
      <p className="text-xs text-slate-500">{SAVED_NOTE}</p>
    </form>
  );
}

// Decides what the apply area shows for the visitor. The backend still checks everything.
// kind: "job" | "internship". item: the public listing (it needs an id).
export default function ApplyPanel({ kind, item }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const config = KINDS[kind];

  if (loading) {
    return (
      <button type="button" disabled className="btn-primary w-full opacity-60">
        Loading...
      </button>
    );
  }

  if (!user) {
    return (
      <div className="space-y-3">
        {/* Login sends the visitor back to this page afterwards. */}
        <Link to="/login" state={{ from: location }} className="btn-primary w-full">
          Log in to apply
        </Link>
        <p className="text-xs text-slate-500">
          New here?{" "}
          <Link to="/register" state={{ from: location }} className="font-medium text-brand hover:underline">
            Create a student account
          </Link>
          .
        </p>
      </div>
    );
  }

  if (user.role !== "student") {
    return <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">Only student accounts can apply for {config.nouns}.</p>;
  }

  return <StudentApply key={`${kind}-${user.id}-${item.id}`} kind={kind} item={item} />;
}