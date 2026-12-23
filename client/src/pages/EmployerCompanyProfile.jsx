import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil } from "lucide-react";
import CompanyCompletion from "../components/CompanyCompletion.jsx";
import CompanyLogo from "../components/CompanyLogo.jsx";
import EmployerLayout from "../components/EmployerLayout.jsx";
import FormField from "../components/FormField.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import VerificationBadge from "../components/VerificationBadge.jsx";
import VerificationNotice from "../components/VerificationNotice.jsx";
import { getCompany, updateCompany } from "../services/employerService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { COMPANY_SIZES, DESCRIPTION_MAX, LOGO_MAX, validateCompanyForm } from "../utils/employerValidators.js";

const EDITABLE = ["companyName", "logo", "website", "industry", "companySize", "description", "location", "contactEmail", "contactPhone"];
const emptyForm = Object.fromEntries(EDITABLE.map((name) => [name, ""]));

const toForm = (company) => Object.fromEntries(EDITABLE.map((name) => [name, company?.[name] ?? ""]));

export default function EmployerCompanyProfile() {
  const [retryCount, setRetryCount] = useState(0);
  const [load, setLoad] = useState(null); // { key, ready } | { key, error }
  const [company, setCompany] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type, text }
  const [editing, setEditing] = useState(false);
  const savingRef = useRef(false); // blocks a second submit before React re-renders

  const requestKey = JSON.stringify([retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    getCompany(controller.signal)
      .then((data) => {
        setCompany(data.company);
        setForm(toForm(data.company));
        setLoad({ key: requestKey, ready: true });
      })
      .catch((error) => {
        if (isCanceled(error)) return;
        if (error.response?.status === 404) {
          setEditing(true); // no company yet: go straight to the create form
          setLoad({ key: requestKey, ready: true });
        } else {
          setLoad({ key: requestKey, error: describeApiError(error) });
        }
      });
    return () => controller.abort();
  }, [requestKey]);

  const current = load !== null && load.key === requestKey ? load : null;
  const nameLocked = company?.verificationStatus === "approved";

  const setField = (name) => (value) => {
    setForm((previous) => ({ ...previous, [name]: value }));
    if (errors[name]) setErrors((previous) => ({ ...previous, [name]: undefined }));
    if (message?.type === "success") setMessage(null);
  };

  const startEditing = () => {
    setForm(toForm(company));
    setErrors({});
    setMessage(null);
    setEditing(true);
  };

  // Cancel throws away everything typed and goes back to the saved values.
  const cancelEditing = () => {
    if (savingRef.current) return;
    setForm(toForm(company));
    setErrors({});
    setMessage(null);
    setEditing(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (savingRef.current) return;

    const found = validateCompanyForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setMessage({ type: "error", text: "Please correct the errors and try again." });
      document.getElementById(Object.keys(found)[0])?.focus();
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setMessage(null);

    try {
      // Only the editable fields are sent. The owner, status and slug are never part of this request.
      const body = Object.fromEntries(EDITABLE.map((name) => [name, form[name].trim()]));
      if (nameLocked) delete body.companyName;
      const data = await updateCompany(body);
      setCompany(data.company);
      setForm(toForm(data.company));
      setEditing(false);
      setMessage({ type: "success", text: data.message });
    } catch (error) {
      const data = error.response?.data;
      if (error.response?.status === 400 && data?.errors) {
        const { form: formError, ...fields } = data.errors;
        setErrors(fields);
        setMessage({ type: "error", text: formError || data.message });
      } else {
        setMessage({ type: "error", text: describeApiError(error) });
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading your company profile...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load your company profile">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else if (company && !editing) {
    const rows = [
      ["Company name", company.companyName],
      ["Website", company.website],
      ["Industry", company.industry],
      ["Company size", company.companySize && `${company.companySize} employees`],
      ["Location", company.location],
      ["Contact email", company.contactEmail],
      ["Contact phone", company.contactPhone],
    ];
    body = (
      <div className="space-y-6">
        {message && (
          <StatusMessage variant={message.type} title={message.type === "success" ? "Saved" : "Something went wrong"}>
            {message.text}
          </StatusMessage>
        )}

        <div className="card p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <CompanyLogo logo={company.logo} name={company.companyName} size="h-16 w-16" />
              <div className="min-w-0">
                <h2 className="break-words text-xl font-bold text-navy">{company.companyName}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-sm text-slate-600">Verification status</span>
                  <VerificationBadge status={company.verificationStatus} />
                </div>
              </div>
            </div>
            <button type="button" onClick={startEditing} className="btn-primary w-full shrink-0 sm:w-auto">
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit company profile
            </button>
          </div>
          <p className="mt-4 text-sm text-slate-600">The verification status is set by GBeyond Skills. You cannot change it here.</p>

          <dl className="mt-6 divide-y divide-slate-100 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="text-slate-500">{label}</dt>
                <dd className="min-w-0 break-words font-medium text-navy sm:text-right">{value || <span className="font-normal text-slate-400">Not added</span>}</dd>
              </div>
            ))}
            <div className="py-3">
              <dt className="text-slate-500">Description</dt>
              <dd className="mt-1 whitespace-pre-line break-words font-medium text-navy">
                {company.description || <span className="font-normal text-slate-400">Not added</span>}
              </dd>
            </div>
          </dl>
        </div>

        <CompanyCompletion completion={company.profileCompletion} showLink={false} />
        {company.profileCompletion.percent < 100 && (
          <button type="button" onClick={startEditing} className="btn-secondary">
            Complete your profile
          </button>
        )}
      </div>
    );
  } else {
    const descriptionLength = form.description.trim().length;
    body = (
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {!company && (
          <StatusMessage variant="info" title="Create your company profile">
            Your account does not have a company profile yet. Add your company name to create it.
          </StatusMessage>
        )}

        {company && (
          <div className="card p-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-navy">Verification status</span>
              <VerificationBadge status={company.verificationStatus} />
            </div>
          <p className="mt-4 text-sm text-slate-600">The verification status is set by GBeyond Skills. You cannot change it here.</p>
          <VerificationNotice company={company} />
          </div>
        )}

        <div className="card grid gap-5 p-6 sm:grid-cols-2">
          {nameLocked ? (
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-sm font-medium text-slate-700">Company name</p>
              <p className="input-field min-h-11 bg-slate-50 text-slate-700">{company.companyName}</p>
              <p className="mt-1.5 text-xs text-slate-500">The name of an approved company cannot be changed.</p>
            </div>
          ) : (
            <FormField
              id="companyName"
              label="Company name"
              autoComplete="organization"
              value={form.companyName}
              onChange={setField("companyName")}
              error={errors.companyName}
              className="sm:col-span-2"
            />
          )}

          <div className="sm:col-span-2">
            <div className="flex items-start gap-4">
              <CompanyLogo key={form.logo} logo={errors.logo ? "" : form.logo.trim()} name={form.companyName} size="h-14 w-14" />
              <div className="min-w-0 flex-1">
                <FormField
                  id="logo"
                  label="Company logo address"
                  type="url"
                  inputMode="url"
                  placeholder="https://www.example.com/logo.png"
                  required={false}
                  maxLength={LOGO_MAX}
                  value={form.logo}
                  onChange={setField("logo")}
                  error={errors.logo}
                />
                <p className="mt-1.5 text-xs text-slate-500">Paste the web address of your logo image. File upload is not available yet.</p>
              </div>
            </div>
          </div>

          <FormField
            id="website"
            label="Website"
            type="url"
            inputMode="url"
            placeholder="https://www.example.com"
            required={false}
            value={form.website}
            onChange={setField("website")}
            error={errors.website}
          />

          <FormField
            id="industry"
            label="Industry"
            placeholder="For example Software or Education"
            required={false}
            value={form.industry}
            onChange={setField("industry")}
            error={errors.industry}
          />

          <FormField
            id="companySize"
            label="Company size (employees)"
            options={COMPANY_SIZES}
            placeholder="Select company size"
            required={false}
            value={form.companySize}
            onChange={setField("companySize")}
            error={errors.companySize}
          />

          <FormField
            id="location"
            label="Location"
            placeholder="City, State"
            required={false}
            value={form.location}
            onChange={setField("location")}
            error={errors.location}
          />

          <div className="sm:col-span-2">
            <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={6}
              value={form.description}
              onChange={(event) => setField("description")(event.target.value)}
              aria-invalid={errors.description ? "true" : "false"}
              aria-describedby="description-help"
              placeholder="Tell students what your company does."
              className={`input-field resize-y ${errors.description ? "border-red-500" : ""}`}
            />
            <div id="description-help" className="mt-1.5 flex items-start justify-between gap-3 text-xs text-slate-500">
              <span>{errors.description ? <span className="text-sm font-medium text-red-600" role="alert">{errors.description}</span> : "Optional."}</span>
              <span className={descriptionLength > DESCRIPTION_MAX ? "font-semibold text-red-700" : ""}>
                {descriptionLength} / {DESCRIPTION_MAX}
              </span>
            </div>
          </div>

          <FormField
            id="contactEmail"
            label="Contact email"
            type="email"
            autoComplete="email"
            placeholder="hr@company.com"
            required={false}
            value={form.contactEmail}
            onChange={setField("contactEmail")}
            error={errors.contactEmail}
          />

          <FormField
            id="contactPhone"
            label="Contact phone"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit mobile number"
            required={false}
            value={form.contactPhone}
            onChange={(value) => setField("contactPhone")(value.replace(/\D/g, ""))}
            error={errors.contactPhone}
          />
        </div>

        {message && (
          <StatusMessage variant={message.type} title={message.type === "success" ? "Saved" : "We could not save your changes"}>
            {message.text}
          </StatusMessage>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="submit" disabled={saving} aria-busy={saving} className="btn-primary disabled:cursor-not-allowed disabled:opacity-70">
            {saving ? "Saving..." : company ? "Save changes" : "Create company profile"}
          </button>
          {company ? (
            <button type="button" onClick={cancelEditing} disabled={saving} className="btn-secondary disabled:opacity-70">
              Cancel
            </button>
          ) : (
            <Link to="/employer/dashboard" className="btn-secondary">
              Back to dashboard
            </Link>
          )}
        </div>
      </form>
    );
  }

  return (
    <EmployerLayout
      eyebrow="Employer account"
      title="Company Profile"
      subtitle="The details students will see about your company."
    >
      {body}
    </EmployerLayout>
  );
}