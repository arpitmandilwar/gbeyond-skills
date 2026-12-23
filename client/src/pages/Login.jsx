import { useRef, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import CheckboxField from "../components/CheckboxField.jsx";
import FormField from "../components/FormField.jsx";
import PasswordField from "../components/PasswordField.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import useForm from "../hooks/useForm.js";
import { validateLogin } from "../utils/validators.js";

const initialValues = { email: "", password: "", remember: false };
const idleStatus = { type: "idle", message: "" };

// Send the user back to the page they originally asked for, or to their own dashboard.
function getRedirectPath(state, role) {
  const from = state?.from;
  if (from?.pathname && from.pathname !== "/login" && from.pathname !== "/register") {
    return `${from.pathname}${from.search ?? ""}`;
  }
    return role === "employer" ? "/employer/dashboard" : "/dashboard";
}

export default function Login() {
  const { values, errors, setValue, handleBlur, handleSubmit, clearFields } = useForm(
    initialValues,
    validateLogin
  );
  const { user, login } = useAuth();
  const location = useLocation();
  const [status, setStatus] = useState(idleStatus);
  const [forgotClicked, setForgotClicked] = useState(false);
  const submittingRef = useRef(false); // blocks a second submit before React re-renders

  const submitting = status.type === "submitting";

  const change = (name) => (value) => {
    setStatus((current) => (current.type === "submitting" ? current : idleStatus));
    setValue(name, value);
  };

  const onValid = async (formValues) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setForgotClicked(false);
    setStatus({ type: "submitting", message: "" });

    try {
      await login({ email: formValues.email.trim(), password: formValues.password });
      // Nothing else to do here: once the signed-in user is stored, this page redirects.
    } catch (error) {
      const data = error.response?.data;
      let message = data?.message;
      if (!message) {
        message = error.request
          ? "We could not reach the server. Check that the backend is running and try again."
          : "Something went wrong. Please try again.";
      }
      clearFields(["password"]);
      setStatus({ type: "error", message });
      document.getElementById("password")?.focus();
    } finally {
      submittingRef.current = false;
    }
  };

  // Already signed in (or just signed in): go to the destination.
  if (user) {
    return <Navigate to={getRedirectPath(location.state, user.role)} replace />
  }

  return (
    <AuthLayout
      title="Welcome Back!"
      subtitle="Sign in to continue your learning and career journey."
      footer={
        <>
          New to GBeyond Skills?{" "}
          <Link to="/register" className="font-semibold text-brand hover:text-brand-dark hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onValid)} noValidate className="mt-8 space-y-5">
        <FormField
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={change("email")}
          onBlur={handleBlur("email")}
          error={errors.email}
        />

        <PasswordField
          id="password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={values.password}
          onChange={change("password")}
          onBlur={handleBlur("password")}
          error={errors.password}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <CheckboxField id="remember" checked={values.remember} onChange={change("remember")}>
            Remember me
          </CheckboxField>
          <button
            type="button"
            onClick={() => setForgotClicked(true)}
            className="min-h-11 rounded text-sm font-semibold text-brand hover:text-brand-dark hover:underline"
          >
            Forgot password?
          </button>
        </div>

        {forgotClicked && (
          <StatusMessage>Password reset is not available yet. It will be added in a later phase.</StatusMessage>
        )}

        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="btn-primary btn-lg w-full disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting ? (
            <>
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                aria-hidden="true"
              />
              Logging in...
            </>
          ) : (
            "Login"
          )}
        </button>

        {status.type === "error" && (
          <StatusMessage variant="error" title="We could not log you in">
            {status.message}
          </StatusMessage>
        )}
      </form>
    </AuthLayout>
  );
}