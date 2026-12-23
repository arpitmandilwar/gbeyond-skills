import { useRef, useState } from "react";
import FormField from "./FormField.jsx";
import StatusMessage from "./StatusMessage.jsx";
import { degreeOptions } from "../data/authOptions.js";
import useAuth from "../hooks/useAuth.js";
import useForm from "../hooks/useForm.js";
import { updateProfile } from "../services/userService.js";
import { MAX_SKILLS, parseSkills, validateProfile } from "../utils/profileValidation.js";

const digitsOnly = (value) => value.replace(/\D/g, "");
const idleStatus = { type: "idle", message: "" };

export default function ProfileEditForm({ profile, onCancel, onSaved }) {
  const { refreshUser } = useAuth();

  const { values, errors, setValue, handleBlur, handleSubmit } = useForm(
    {
      fullName: profile.fullName,
      phone: profile.phone,
      college: profile.college,
      degree: profile.degree,
      graduationYear: String(profile.graduationYear),
      skills: profile.skills.join(", "),
    },
    validateProfile
  );

  const [serverErrors, setServerErrors] = useState({});
  const [status, setStatus] = useState(idleStatus);
  const submittingRef = useRef(false); // blocks a second submit before React re-renders

  const submitting = status.type === "submitting";

  const change = (name, transform = (value) => value) => (value) => {
    setServerErrors(({ [name]: _removed, ...rest }) => rest);
    setStatus((current) => (current.type === "submitting" ? current : idleStatus));
    setValue(name, transform(value));
  };

  const fieldError = (name) => errors[name] || serverErrors[name];

  const onValid = async (formValues) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setServerErrors({});
    setStatus({ type: "submitting", message: "" });

    try {
      // Only the six editable fields are sent. Email and role are never part of the request.
      const result = await updateProfile({
        fullName: formValues.fullName.trim(),
        phone: formValues.phone.trim(),
        college: formValues.college.trim(),
        degree: formValues.degree,
        graduationYear: Number(formValues.graduationYear),
        skills: parseSkills(formValues.skills),
      });

      await refreshUser(); // keeps the navbar, dashboard and sidebar in step with the saved data
      onSaved(result.user, result.message);
    } catch (error) {
      if (error.response?.status === 401) {
        // The session has expired. This clears the signed-in state, and the route guard
        // then sends the student to the login page.
        await refreshUser();
        return;
      }

      const data = error.response?.data;
      const fieldErrors = data?.errors && typeof data.errors === "object" ? data.errors : {};
      setServerErrors(fieldErrors);

      let message = data?.message;
      if (!message) {
        message = error.request
          ? "We could not reach the server. Check that the backend is running and try again."
          : "Something went wrong. Please try again.";
      }
      setStatus({ type: "error", message });

      const firstField = Object.keys(fieldErrors)[0];
      if (firstField) document.getElementById(firstField)?.focus();
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate className="space-y-5" aria-busy={submitting}>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          id="fullName"
          label="Full name"
          value={values.fullName}
          onChange={change("fullName")}
          onBlur={handleBlur("fullName")}
          error={fieldError("fullName")}
          autoComplete="name"
          maxLength={100}
        />

        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
            Email address
          </label>
          <input
            id="email"
            type="email"
            value={profile.email}
            readOnly
            aria-readonly="true"
            aria-describedby="email-hint"
            className="input-field min-h-11 cursor-not-allowed bg-slate-100 text-slate-600"
          />
          <p id="email-hint" className="mt-1.5 text-xs text-slate-500">
            Your email address cannot be changed.
          </p>
        </div>

        <FormField
          id="phone"
          label="Mobile number"
          value={values.phone}
          onChange={change("phone", digitsOnly)}
          onBlur={handleBlur("phone")}
          error={fieldError("phone")}
          autoComplete="tel-national"
          inputMode="numeric"
          maxLength={10}
          hint="10-digit Indian mobile number"
        />

        <FormField
          id="college"
          label="College or university"
          value={values.college}
          onChange={change("college")}
          onBlur={handleBlur("college")}
          error={fieldError("college")}
          autoComplete="organization"
          maxLength={150}
        />

        <FormField
          id="degree"
          label="Degree"
          value={values.degree}
          onChange={change("degree")}
          onBlur={handleBlur("degree")}
          error={fieldError("degree")}
          options={degreeOptions}
          placeholder="Select your degree"
        />

        <FormField
          id="graduationYear"
          label="Graduation year"
          value={values.graduationYear}
          onChange={change("graduationYear", digitsOnly)}
          onBlur={handleBlur("graduationYear")}
          error={fieldError("graduationYear")}
          inputMode="numeric"
          maxLength={4}
        />
      </div>

      <FormField
        id="skills"
        label="Skills"
        value={values.skills}
        onChange={change("skills")}
        onBlur={handleBlur("skills")}
        error={fieldError("skills")}
        required={false}
        placeholder="React, Node.js, SQL"
        hint={`Optional. Separate skills with commas, up to ${MAX_SKILLS}.`}
      />

      {status.type === "error" && <StatusMessage variant="error">{status.message}</StatusMessage>}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
          {submitting ? "Saving..." : "Save changes"}
        </button>
        <button type="button" onClick={onCancel} disabled={submitting} className="btn-secondary w-full sm:w-auto">
          Cancel
        </button>
      </div>
    </form>
  );
}