import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import FormField from "./FormField.jsx";
import StatusMessage from "./StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { saveListing } from "../services/employerListingService.js";
import { describeApiError } from "../utils/apiError.js";
import { KINDS, formFromListing, payloadFor, startingForm, validateListing } from "../utils/employerListings.js";
import { CURRENCIES as JOB_CURRENCIES, EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, WORK_MODES } from "../utils/jobForm.js";
import { CURRENCIES as STIPEND_CURRENCIES, DURATION_UNITS, INTERNSHIP_TYPES, PAID_OPTIONS } from "../utils/internshipForm.js";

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

// The create and edit form for an employer's job or internship.
//   kind     "job" | "internship"
//   company  the employer's own company (its name is shown, never typed)
//   listing  the listing being edited, or null to create one
export default function EmployerListingForm({ kind, company, listing }) {
  const config = KINDS[kind];
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [values, setValues] = useState(() => (listing ? formFromListing(kind, listing, company.companyName) : startingForm(kind, company.companyName)));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [pending, setPending] = useState(null); // "draft" | "submit" while a request is running
  const savingRef = useRef(false); // blocks a second submit before React re-renders

  const saving = pending !== null;
  const isApproved = listing?.status === "approved";

  const set = (name) => (value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors(({ [name]: _removed, ...rest }) => rest);
  };

  const focusFirst = (fieldErrors) => {
    const first = Object.keys(fieldErrors).find((key) => document.getElementById(key));
    if (first) document.getElementById(first)?.focus();
  };

  const submit = async (action) => {
    if (savingRef.current) return;

    const clientErrors = validateListing(kind, values);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setStatus({ type: "error", message: "Please correct the highlighted fields." });
      focusFirst(clientErrors);
      return;
    }

    savingRef.current = true;
    setPending(action);
    setErrors({});
    setStatus({ type: "idle", message: "" });

    try {
      const result = await saveListing(kind, listing?.id ?? null, payloadFor(kind, values, action));
      navigate(config.path, { state: { notice: result.message } });
    } catch (error) {
      if (error.response?.status === 401) {
        await refreshUser(); // the session has expired: the route guard sends the employer to login
        return;
      }
      const data = error.response?.data;
      const fieldErrors = data?.errors && typeof data.errors === "object" ? data.errors : {};
      const { form: _form, ...fields } = fieldErrors;
      setErrors(fields);
      setStatus({ type: "error", message: data?.message || describeApiError(error) });
      focusFirst(fields);
    } finally {
      savingRef.current = false;
      setPending(null);
    }
  };

  const isJob = kind === "job";

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit(isApproved ? "submit" : "draft"); // pressing Enter in a field never sends a listing for approval by accident
      }}
      noValidate
      className="space-y-6"
      aria-busy={saving}
    >
      <Panel title={`${config.Noun} details`}>
        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-700">Company</p>
          <p className="input-field min-h-11 bg-slate-50 text-slate-700" data-testid="company-name">{company.companyName}</p>
          <p className="mt-1.5 text-xs text-slate-500">Filled in from your company profile. You cannot change it here.</p>
        </div>
        <FormField id="title" label={`${config.Noun} title`} value={values.title} onChange={set("title")} error={errors.title} maxLength={120} />
        <TextArea id="description" label="Description" rows={6} value={values.description} onChange={set("description")} error={errors.description} maxLength={5000} hint="20 to 5000 characters. Describe the real work honestly." />
        <TextArea id="responsibilities" label="Responsibilities" value={values.responsibilities} onChange={set("responsibilities")} error={errors.responsibilities} required={false} hint="One per line. Up to 20." />
        <TextArea id="requirements" label="Qualifications" value={values.requirements} onChange={set("requirements")} error={errors.requirements} required={false} hint="One per line. Up to 20." />
        <FormField id="requiredSkills" label="Required skills" value={values.requiredSkills} onChange={set("requiredSkills")} error={errors.requiredSkills} required={false} placeholder="JavaScript, React, SQL" hint="Separate skills with commas. Up to 20." />
        <TextArea id="benefits" label="Benefits" value={values.benefits} onChange={set("benefits")} error={errors.benefits} required={false} hint="One per line. Optional." />
      </Panel>

      <Panel title="Work details">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="location" label="Location" value={values.location} onChange={set("location")} error={errors.location} maxLength={100} hint="For example Lucknow, Uttar Pradesh." />
          <FormField id="workMode" label="Work mode" value={values.workMode} onChange={set("workMode")} error={errors.workMode} options={WORK_MODES} placeholder="Select a work mode" />
          {isJob ? (
            <>
              <FormField id="employmentType" label="Employment type" value={values.employmentType} onChange={set("employmentType")} error={errors.employmentType} options={EMPLOYMENT_TYPES} placeholder="Select a type" />
              <FormField id="experienceLevel" label="Experience level" value={values.experienceLevel} onChange={set("experienceLevel")} error={errors.experienceLevel} options={EXPERIENCE_LEVELS} placeholder="Select a level" />
              <FormField id="minExperience" label="Minimum experience (years)" inputMode="decimal" value={values.minExperience} onChange={set("minExperience")} error={errors.minExperience} />
              <FormField id="maxExperience" label="Maximum experience (years)" inputMode="decimal" value={values.maxExperience} onChange={set("maxExperience")} error={errors.maxExperience} required={false} hint="Optional." />
            </>
          ) : (
            <>
              <FormField id="internshipType" label="Internship type" value={values.internshipType} onChange={set("internshipType")} error={errors.internshipType} options={INTERNSHIP_TYPES} placeholder="Select a type" />
              <FormField id="duration" label="Duration" inputMode="numeric" value={values.duration} onChange={set("duration")} error={errors.duration} hint="A whole number. Up to 52 weeks or 12 months." />
              <FormField id="durationUnit" label="Duration unit" value={values.durationUnit} onChange={set("durationUnit")} error={errors.durationUnit} options={DURATION_UNITS} />
              <FormField id="startDate" label="Start date" type="date" value={values.startDate} onChange={set("startDate")} error={errors.startDate} required={false} hint="Optional. Not before the deadline." />
            </>
          )}
          <FormField id="vacancies" label="Number of vacancies" inputMode="numeric" value={values.vacancies} onChange={set("vacancies")} error={errors.vacancies} />
          <FormField id="applicationDeadline" label="Application deadline" type="date" value={values.applicationDeadline} onChange={set("applicationDeadline")} error={errors.applicationDeadline} hint="Open until the end of this day (Indian time). Must be in the future." />
        </div>
      </Panel>

      <Panel title={isJob ? "Salary" : "Pay"} description={isJob ? "Optional. Leave both empty if you do not want to show a salary." : "Say clearly whether the internship is paid."}>
        {isJob ? (
          <div className="grid gap-5 sm:grid-cols-3">
            <FormField id="salaryMin" label="Minimum salary per year" inputMode="numeric" value={values.salaryMin} onChange={set("salaryMin")} error={errors.salaryMin} required={false} />
            <FormField id="salaryMax" label="Maximum salary per year" inputMode="numeric" value={values.salaryMax} onChange={set("salaryMax")} error={errors.salaryMax} required={false} />
            <FormField id="salaryCurrency" label="Currency" value={values.salaryCurrency} onChange={set("salaryCurrency")} error={errors.salaryCurrency} options={JOB_CURRENCIES} />
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-3">
            <FormField id="paid" label="Paid or unpaid" value={values.paid} onChange={set("paid")} error={errors.paid} options={PAID_OPTIONS} placeholder="Select one" />
            {values.paid === "Paid" && (
              <>
                <FormField id="stipendAmount" label="Stipend per month" inputMode="numeric" value={values.stipendAmount} onChange={set("stipendAmount")} error={errors.stipendAmount} required={false} hint="Optional." />
                <FormField id="stipendCurrency" label="Currency" value={values.stipendCurrency} onChange={set("stipendCurrency")} error={errors.stipendCurrency} options={STIPEND_CURRENCIES} />
              </>
            )}
          </div>
        )}
        <FormField id="applicationUrl" label="Application link" type="url" value={values.applicationUrl} onChange={set("applicationUrl")} error={errors.applicationUrl} required={false} placeholder="https://..." hint="Optional. A link on your own site." />
      </Panel>

      {isApproved ? (
        <StatusMessage variant="info" title="This listing is approved">
          Saving your changes sends it back for admin approval, and it is hidden from students until it is approved again.
        </StatusMessage>
      ) : (
        <p className="text-sm text-slate-600">
          A draft is private. <strong>Submit for approval</strong> sends the {config.noun} to an admin. It is not visible to students until it is approved and published.
        </p>
      )}

      {status.type === "error" && <StatusMessage variant="error">{status.message}</StatusMessage>}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link to={config.path} className="btn-secondary">
          Cancel
        </Link>
        {!isApproved && (
          <button type="button" onClick={() => submit("draft")} disabled={saving} className="btn-secondary disabled:cursor-not-allowed disabled:opacity-60">
            {pending === "draft" ? "Saving..." : "Save as draft"}
          </button>
        )}
        <button type="button" onClick={() => submit("submit")} disabled={saving} className="btn-primary disabled:cursor-not-allowed disabled:opacity-60">
          {pending === "submit" ? "Submitting..." : isApproved ? "Save and resubmit" : "Submit for approval"}
        </button>
      </div>
    </form>
  );
}