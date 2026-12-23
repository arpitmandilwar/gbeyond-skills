import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import FormField from "./FormField.jsx";
import StatusMessage from "./StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { createJob, updateJob } from "../services/adminJobService.js";
import { describeApiError } from "../utils/apiError.js";
import {
  CURRENCIES,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  WORK_MODES,
  buildJobPayload,
  validateJobForm,
} from "../utils/jobForm.js";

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

export default function JobForm({ mode, jobId, initialValues }) {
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

    const clientErrors = validateJobForm(values);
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
      const payload = buildJobPayload(values);
      const result = mode === "create" ? await createJob(payload) : await updateJob(jobId, payload);
      navigate("/admin/jobs", {
        state: { notice: `"${result.job.title}" was ${mode === "create" ? "created" : "updated"}.` },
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
      <Panel title="Job details" description="Only add real openings from real employers. Do not publish made-up vacancies.">
        <FormField id="title" label="Job title" value={values.title} onChange={set("title")} error={errors.title} maxLength={120} />
        <FormField
          id="companyName"
          label="Company name"
          value={values.companyName}
          onChange={set("companyName")}
          error={errors.companyName}
          maxLength={100}
        />
        <FormField
          id="companyLogo"
          label="Company logo URL"
          type="url"
          value={values.companyLogo}
          onChange={set("companyLogo")}
          error={errors.companyLogo}
          required={false}
          placeholder="https://..."
          hint="Optional."
        />
        <TextArea
          id="description"
          label="Description"
          rows={6}
          value={values.description}
          onChange={set("description")}
          error={errors.description}
          maxLength={5000}
          hint="20 to 5000 characters."
        />
        <TextArea
          id="responsibilities"
          label="Responsibilities"
          value={values.responsibilities}
          onChange={set("responsibilities")}
          error={errors.responsibilities}
          required={false}
          hint="One per line. Up to 20."
        />
        <TextArea
          id="requirements"
          label="Requirements"
          value={values.requirements}
          onChange={set("requirements")}
          error={errors.requirements}
          required={false}
          hint="One per line. Up to 20."
        />
        <FormField
          id="requiredSkills"
          label="Required skills"
          value={values.requiredSkills}
          onChange={set("requiredSkills")}
          error={errors.requiredSkills}
          required={false}
          placeholder="JavaScript, React, SQL"
          hint="Separate skills with commas. Up to 20."
        />
        <TextArea
          id="benefits"
          label="Benefits"
          value={values.benefits}
          onChange={set("benefits")}
          error={errors.benefits}
          required={false}
          hint="One per line. Optional."
        />
      </Panel>

      <Panel title="Work details">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="location" label="Location" value={values.location} onChange={set("location")} error={errors.location} maxLength={100} hint="For example Lucknow, Uttar Pradesh or India." />
          <FormField
            id="workMode"
            label="Work mode"
            value={values.workMode}
            onChange={set("workMode")}
            error={errors.workMode}
            options={WORK_MODES}
            placeholder="Select a work mode"
          />
          <FormField
            id="employmentType"
            label="Employment type"
            value={values.employmentType}
            onChange={set("employmentType")}
            error={errors.employmentType}
            options={EMPLOYMENT_TYPES}
            placeholder="Select a type"
          />
          <FormField
            id="experienceLevel"
            label="Experience level"
            value={values.experienceLevel}
            onChange={set("experienceLevel")}
            error={errors.experienceLevel}
            options={EXPERIENCE_LEVELS}
            placeholder="Select a level"
          />
          <FormField
            id="minExperience"
            label="Minimum experience (years)"
            inputMode="decimal"
            value={values.minExperience}
            onChange={set("minExperience")}
            error={errors.minExperience}
          />
          <FormField
            id="maxExperience"
            label="Maximum experience (years)"
            inputMode="decimal"
            value={values.maxExperience}
            onChange={set("maxExperience")}
            error={errors.maxExperience}
            required={false}
            hint="Optional. Leave empty for no upper limit."
          />
          <FormField
            id="vacancies"
            label="Vacancies"
            inputMode="numeric"
            value={values.vacancies}
            onChange={set("vacancies")}
            error={errors.vacancies}
          />
          <FormField
            id="applicationDeadline"
            label="Application deadline"
            type="date"
            value={values.applicationDeadline}
            onChange={set("applicationDeadline")}
            error={errors.applicationDeadline}
            hint="The job stays open until the end of this day (Indian time)."
          />
        </div>
      </Panel>

      <Panel title="Salary and applying" description="Salary is optional. Add it only when the employer has shared it.">
        <div className="grid gap-5 sm:grid-cols-3">
          <FormField
            id="salaryMin"
            label="Minimum salary"
            inputMode="numeric"
            value={values.salaryMin}
            onChange={set("salaryMin")}
            error={errors.salaryMin}
            required={false}
          />
          <FormField
            id="salaryMax"
            label="Maximum salary"
            inputMode="numeric"
            value={values.salaryMax}
            onChange={set("salaryMax")}
            error={errors.salaryMax}
            required={false}
          />
          <FormField
            id="salaryCurrency"
            label="Currency"
            value={values.salaryCurrency}
            onChange={set("salaryCurrency")}
            error={errors.salaryCurrency}
            options={CURRENCIES}
          />
        </div>
        <FormField
          id="applicationUrl"
          label="Application link"
          type="url"
          value={values.applicationUrl}
          onChange={set("applicationUrl")}
          error={errors.applicationUrl}
          required={false}
          placeholder="https://..."
          hint="Optional. Where candidates apply, on the employer's own site. Applications inside GBeyond Skills are not available yet."
        />
        <FormField
          id="slug"
          label="Slug (web address)"
          value={values.slug}
          onChange={(value) => set("slug")(value.toLowerCase())}
          error={errors.slug}
          required={false}
          maxLength={100}
          hint={
            mode === "create"
              ? "Optional. Leave empty to create it from the title and company."
              : `The job link is /jobs/${values.slug || "your-job"}. Changing it breaks old links.`
          }
        />
      </Panel>

      {mode === "create" && (
        <p className="text-sm text-slate-600">
          New jobs are saved as <strong>pending</strong> and are not visible to the public. Approve and publish them from the jobs list.
        </p>
      )}

      {status.type === "error" && <StatusMessage variant="error">{status.message}</StatusMessage>}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link to="/admin/jobs" className="btn-secondary">
          Cancel
        </Link>
        <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
          {submitting ? "Saving..." : mode === "create" ? "Create job" : "Save changes"}
        </button>
      </div>
    </form>
  );
}