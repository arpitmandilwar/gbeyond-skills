import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import FormField from "./FormField.jsx";
import StatusMessage from "./StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { createInternship, updateInternship } from "../services/adminInternshipService.js";
import { describeApiError } from "../utils/apiError.js";
import {
  CURRENCIES,
  DURATION_UNITS,
  INTERNSHIP_TYPES,
  PAID_OPTIONS,
  WORK_MODES,
  buildInternshipPayload,
  validateInternshipForm,
} from "../utils/internshipForm.js";

function Panel({ title, description, children }) {
  return (
    <section className="card p-6 sm:p-8">
      <h2 className="text-lg font-bold text-navy">{title}</h2>
      {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function TextArea({ id, label, value, onChange, error, hint, rows = 4, required = true, maxLength }) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <textarea
        id={id}
        name={id}
        rows={rows}
        value={value}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? "true" : "false"}
        aria-describedby={describedBy}
        aria-required={required ? "true" : "false"}
        className={`input-field ${error ? "border-red-500 focus:border-red-500 focus:ring-red-500/30" : ""}`}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

const idleStatus = { type: "idle", message: "" };

export default function InternshipForm({ mode, internshipId, initialValues }) {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(idleStatus);
  const submittingRef = useRef(false); // blocks a second submit before React re-renders

  const submitting = status.type === "submitting";

  const set = (name) => (value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors(({ [name]: _removed, ...rest }) => rest);
  };

  const focusFirst = (fieldErrors) => {
    const first = Object.keys(fieldErrors).find((key) => document.getElementById(key));
    if (first) document.getElementById(first)?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const clientErrors = validateInternshipForm(values);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setStatus({ type: "error", message: "Please correct the highlighted fields." });
      focusFirst(clientErrors);
      return;
    }

    submittingRef.current = true;
    setErrors({});
    setStatus({ type: "submitting", message: "" });

    try {
      const payload = buildInternshipPayload(values);
      const result = mode === "create" ? await createInternship(payload) : await updateInternship(internshipId, payload);
      navigate("/admin/internships", {
        state: { notice: `"${result.internship.title}" was ${mode === "create" ? "created" : "updated"}.` },
      });
    } catch (error) {
      if (error.response?.status === 401) {
        await refreshUser(); // the session has expired: the route guard sends the admin to login
        return;
      }
      const data = error.response?.data;
      const fieldErrors = data?.errors && typeof data.errors === "object" ? data.errors : {};
      setErrors(fieldErrors);
      setStatus({ type: "error", message: data?.message || describeApiError(error) });
      focusFirst(fieldErrors);
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6" aria-busy={submitting}>
      <Panel title="Internship details" description="Only add real internships from real employers. Do not publish made-up opportunities.">
        <FormField id="title" label="Internship title" value={values.title} onChange={set("title")} error={errors.title} maxLength={120} />
        <FormField id="companyName" label="Company name" value={values.companyName} onChange={set("companyName")} error={errors.companyName} maxLength={100} />
        <FormField id="companyLogo" label="Company logo URL" type="url" value={values.companyLogo} onChange={set("companyLogo")} error={errors.companyLogo} required={false} placeholder="https://..." hint="Optional." />
        <TextArea id="description" label="Description" rows={6} value={values.description} onChange={set("description")} error={errors.description} maxLength={5000} hint="20 to 5000 characters. Describe the real work honestly, including whether it is paid." />
        <TextArea id="responsibilities" label="Responsibilities" value={values.responsibilities} onChange={set("responsibilities")} error={errors.responsibilities} required={false} hint="One per line. Up to 20." />
        <TextArea id="requirements" label="Requirements" value={values.requirements} onChange={set("requirements")} error={errors.requirements} required={false} hint="One per line. Up to 20." />
        <FormField id="requiredSkills" label="Required skills" value={values.requiredSkills} onChange={set("requiredSkills")} error={errors.requiredSkills} required={false} placeholder="JavaScript, React, SQL" hint="Separate skills with commas. Up to 20." />
        <TextArea id="benefits" label="Benefits" value={values.benefits} onChange={set("benefits")} error={errors.benefits} required={false} hint="One per line. Optional, for example a certificate or mentoring." />
      </Panel>

      <Panel title="Work details">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="location" label="Location" value={values.location} onChange={set("location")} error={errors.location} maxLength={100} hint="For example Lucknow, Uttar Pradesh or India." />
          <FormField id="workMode" label="Work mode" value={values.workMode} onChange={set("workMode")} error={errors.workMode} options={WORK_MODES} placeholder="Select a work mode" />
          <FormField id="internshipType" label="Internship type" value={values.internshipType} onChange={set("internshipType")} error={errors.internshipType} options={INTERNSHIP_TYPES} placeholder="Select a type" />
          <FormField id="vacancies" label="Vacancies" inputMode="numeric" value={values.vacancies} onChange={set("vacancies")} error={errors.vacancies} />
          <FormField id="duration" label="Duration" inputMode="numeric" value={values.duration} onChange={set("duration")} error={errors.duration} hint="A whole number. Up to 52 weeks or 12 months." />
          <FormField id="durationUnit" label="Duration unit" value={values.durationUnit} onChange={set("durationUnit")} error={errors.durationUnit} options={DURATION_UNITS} />
          <FormField id="applicationDeadline" label="Application deadline" type="date" value={values.applicationDeadline} onChange={set("applicationDeadline")} error={errors.applicationDeadline} hint="Open until the end of this day (Indian time)." />
          <FormField id="startDate" label="Start date" type="date" value={values.startDate} onChange={set("startDate")} error={errors.startDate} required={false} hint="Optional. Not before the deadline." />
        </div>
      </Panel>

      <Panel title="Pay and applying" description="Always say clearly whether the internship is paid. Unpaid internships are shown as Unpaid to visitors.">
        <div className="grid gap-5 sm:grid-cols-3">
          <FormField id="paid" label="Paid or unpaid" value={values.paid} onChange={set("paid")} error={errors.paid} options={PAID_OPTIONS} placeholder="Select one" />
          {values.paid === "Paid" && (
            <>
              <FormField id="stipendAmount" label="Stipend per month" inputMode="numeric" value={values.stipendAmount} onChange={set("stipendAmount")} error={errors.stipendAmount} required={false} hint="Optional. Add it only when the employer has shared it." />
              <FormField id="stipendCurrency" label="Currency" value={values.stipendCurrency} onChange={set("stipendCurrency")} error={errors.stipendCurrency} options={CURRENCIES} />
            </>
          )}
        </div>
        <FormField id="applicationUrl" label="Application link" type="url" value={values.applicationUrl} onChange={set("applicationUrl")} error={errors.applicationUrl} required={false} placeholder="https://..." hint="Optional. Where candidates apply, on the employer's own site. Applications inside GBeyond Skills are not available yet." />
        <FormField id="slug" label="Slug (web address)" value={values.slug} onChange={(value) => set("slug")(value.toLowerCase())} error={errors.slug} required={false} maxLength={100} hint={mode === "create" ? "Optional. Leave empty to create it from the title and company." : `The link is /internships/${values.slug || "your-internship"}. Changing it breaks old links.`} />
      </Panel>

      {mode === "create" && (
        <p className="text-sm text-slate-600">
          New internships are saved as <strong>pending</strong> and are not visible to the public. Approve and publish them from the internships list.
        </p>
      )}

      {status.type === "error" && <StatusMessage variant="error">{status.message}</StatusMessage>}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link to="/admin/internships" className="btn-secondary">
          Cancel
        </Link>
        <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
          {submitting ? "Saving..." : mode === "create" ? "Create internship" : "Save changes"}
        </button>
      </div>
    </form>
  );
}