import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import CheckboxField from "../components/CheckboxField.jsx";
import FormField from "../components/FormField.jsx";
import PasswordField from "../components/PasswordField.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { degreeOptions } from "../data/authOptions.js";
import useForm from "../hooks/useForm.js";
import { registerStudent } from "../services/authService.js";
import { validateRegistration } from "../utils/validators.js";

const initialValues = {
  fullName: "",
  email: "",
  mobile: "",
  college: "",
  degree: "",
  graduationYear: "",
  password: "",
  confirmPassword: "",
  acceptedTerms: false,
};

const digitsOnly = (value) => value.replace(/\D/g, "");

// The API calls the mobile number "phone"; the form field id is "mobile".
const toFormFieldErrors = (apiErrors = {}) =>
  Object.fromEntries(
    Object.entries(apiErrors).map(([name, message]) => [name === "phone" ? "mobile" : name, message])
  );

const idleStatus = { type: "idle", message: "" };

export default function Register() {
  const { values, errors, setValue, handleBlur, handleSubmit, reset } = useForm(
    initialValues,
    validateRegistration
  );
  const [serverErrors, setServerErrors] = useState({});
  const [status, setStatus] = useState(idleStatus);
  const submittingRef = useRef(false); // blocks a second submit before React re-renders

  const submitting = status.type === "submitting";

  const change = (name, transform = (value) => value) => (value) => {
    // Editing a field clears the server error for that field and any old result message.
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
      const result = await registerStudent({
        fullName: formValues.fullName.trim(),
        email: formValues.email.trim(),
        phone: formValues.mobile.trim(),
        college: formValues.college.trim(),
        degree: formValues.degree,
        graduationYear: Number(formValues.graduationYear),
        password: formValues.password,
        confirmPassword: formValues.confirmPassword,
      });

      reset(); // clears every field, including the passwords
      setStatus({
        type: "success",
        message: "Your student account has been created. You can now log in.",
      });
    } catch (error) {
      const data = error.response?.data;
      const fieldErrors = toFormFieldErrors(data?.errors);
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
    <AuthLayout
      title="Create Your GBeyond Skills Account"
      subtitle="Start learning, building skills and discovering opportunities."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand hover:text-brand-dark hover:underline">
            Login
          </Link>
          <span className="mt-2 block">
            Hiring?{" "}
            <Link to="/register/employer" className="font-semibold text-brand hover:text-brand-dark hover:underline">
              Register as an employer
            </Link>
          </span>
        </>
      }
    >
      <form onSubmit={handleSubmit(onValid)} noValidate className="mt-8 grid gap-5 sm:grid-cols-2">
        <FormField
          id="fullName"
          label="Full name"
          autoComplete="name"
          placeholder="Your full name"
          value={values.fullName}
          onChange={change("fullName")}
          onBlur={handleBlur("fullName")}
          error={fieldError("fullName")}
          className="sm:col-span-2"
        />

        <FormField
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={change("email")}
          onBlur={handleBlur("email")}
          error={fieldError("email")}
        />

        <FormField
          id="mobile"
          label="Mobile number"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={10}
          placeholder="10-digit mobile number"
          value={values.mobile}
          onChange={change("mobile", digitsOnly)}
          onBlur={handleBlur("mobile")}
          error={fieldError("mobile")}
        />

        <FormField
          id="college"
          label="College or university name"
          autoComplete="organization"
          placeholder="Name of your college or university"
          value={values.college}
          onChange={change("college")}
          onBlur={handleBlur("college")}
          error={fieldError("college")}
          className="sm:col-span-2"
        />

        <FormField
          id="degree"
          label="Degree"
          options={degreeOptions}
          placeholder="Select your degree"
          value={values.degree}
          onChange={change("degree")}
          onBlur={handleBlur("degree")}
          error={fieldError("degree")}
        />

        <FormField
          id="graduationYear"
          label="Graduation year"
          inputMode="numeric"
          maxLength={4}
          placeholder="For example 2027"
          value={values.graduationYear}
          onChange={change("graduationYear", digitsOnly)}
          onBlur={handleBlur("graduationYear")}
          error={fieldError("graduationYear")}
        />

        <PasswordField
          id="password"
          label="Password"
          autoComplete="new-password"
          placeholder="Create a password"
          hint="At least 8 characters, with a letter and a number."
          value={values.password}
          onChange={change("password")}
          onBlur={handleBlur("password")}
          error={fieldError("password")}
        />

        <PasswordField
          id="confirmPassword"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={values.confirmPassword}
          onChange={change("confirmPassword")}
          onBlur={handleBlur("confirmPassword")}
          error={fieldError("confirmPassword")}
        />

        <CheckboxField
          id="acceptedTerms"
          checked={values.acceptedTerms}
          onChange={change("acceptedTerms")}
          onBlur={handleBlur("acceptedTerms")}
          error={errors.acceptedTerms}
          className="sm:col-span-2"
        >
          I agree to the{" "}
          <Link
            to="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-brand hover:underline"
          >
            Terms and Conditions
          </Link>{" "}
          and{" "}
          <Link
            to="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-brand hover:underline"
          >
            Privacy Policy
          </Link>
          .
        </CheckboxField>

        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="btn-primary btn-lg w-full disabled:cursor-not-allowed disabled:opacity-70 sm:col-span-2"
        >
          {submitting ? (
            <>
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                aria-hidden="true"
              />
              Creating account...
            </>
          ) : (
            "Create Account"
          )}
        </button>

        {status.type === "success" && (
          <div className="sm:col-span-2">
            <StatusMessage variant="success" title="Registration successful">
              {status.message}
            </StatusMessage>
          </div>
        )}

        {status.type === "error" && (
          <div className="sm:col-span-2">
            <StatusMessage variant="error" title="We could not create your account">
              {status.message}
            </StatusMessage>
          </div>
        )}
      </form>
    </AuthLayout>
  );
}