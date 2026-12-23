const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_PATTERN = /^[6-9]\d{9}$/;
export const NAME_PATTERN = /^[\p{L}][\p{L}\s.'-]*$/u;

export const isValidEmail = (value) => EMAIL_PATTERN.test(value.trim());
export const isValidIndianMobile = (value) => MOBILE_PATTERN.test(value.trim());

// Keeps only fields that have an error message.
const collectErrors = (checks) =>
  Object.fromEntries(Object.entries(checks).filter(([, message]) => message));

export function validateEmail(value) {
  const email = value.trim();
  if (!email) return "Email address is required.";
  if (!isValidEmail(email)) return "Enter a valid email address, for example name@example.com.";
  return "";
}

export function validateNewPassword(value) {
  if (!value) return "Password is required.";
  if (value.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return "Password must include at least one letter and one number.";
  }
  return "";
}

function validateGraduationYear(value) {
  const year = value.trim();
  const currentYear = new Date().getFullYear();
  const min = currentYear - 10;
  const max = currentYear + 6;

  if (!year) return "Graduation year is required.";
  if (!/^\d{4}$/.test(year)) return "Enter a 4-digit year, for example 2027.";
  if (Number(year) < min || Number(year) > max) return `Enter a year between ${min} and ${max}.`;
  return "";
}

export function validateLogin(values) {
  return collectErrors({
    email: validateEmail(values.email),
    password: values.password ? "" : "Password is required.",
  });
}

// Keys are in the same order as the form fields, so the first error is the first invalid field.
export function validateRegistration(values) {
  const fullName = values.fullName.trim();
  const college = values.college.trim();
  const mobile = values.mobile.trim();

  let fullNameError = "";
  if (!fullName) fullNameError = "Full name is required.";
  else if (fullName.length < 2 || !NAME_PATTERN.test(fullName)) {
    fullNameError = "Enter your full name using letters only.";
  }

  let mobileError = "";
  if (!mobile) mobileError = "Mobile number is required.";
  else if (!isValidIndianMobile(mobile)) {
    mobileError = "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9.";
  }

  let confirmError = "";
  if (!values.confirmPassword) confirmError = "Please confirm your password.";
  else if (values.confirmPassword !== values.password) confirmError = "Passwords do not match.";

  return collectErrors({
    fullName: fullNameError,
    email: validateEmail(values.email),
    mobile: mobileError,
    college: college.length >= 2 ? "" : "College or university name is required.",
    degree: values.degree ? "" : "Select your degree.",
    graduationYear: validateGraduationYear(values.graduationYear),
    password: validateNewPassword(values.password),
    confirmPassword: confirmError,
    acceptedTerms: values.acceptedTerms
      ? ""
      : "You must accept the Terms and Conditions to create an account.",
  });
}