import {
  EMAIL_PATTERN,
  MOBILE_PATTERN,
  NAME_PATTERN,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "../utils/userRules.js";
import {
  COMPANY_NAME_MAX,
  COMPANY_NAME_MIN,
  COMPANY_SIZES,
  DESCRIPTION_MAX,
  EDITABLE_FIELDS,
  INDUSTRY_MAX,
  LOCATION_MAX,
  LOGO_MAX,
  LOGO_PATTERN,
  WEBSITE_MAX,
  WEBSITE_PATTERN,
} from "../utils/companyRules.js";

// Anything that is not a string (for example an object sent to try a NoSQL injection) becomes "".
const text = (value) => (typeof value === "string" ? value.trim() : "");

// Checks one company field. Returns an error message, or "" when the value is fine.
function checkCompanyField(name, value) {
  switch (name) {
    case "companyName":
      if (!value) return "Company name is required.";
      if (value.length < COMPANY_NAME_MIN || value.length > COMPANY_NAME_MAX) {
        return `Company name must be between ${COMPANY_NAME_MIN} and ${COMPANY_NAME_MAX} characters.`;
      }
      return "";
    case "website":
      if (value === "") return "";
      if (value.length > WEBSITE_MAX || !WEBSITE_PATTERN.test(value)) {
        return "Enter a website address starting with http:// or https://.";
      }
      return "";
    case "logo":
      if (value === "") return "";
      return value.length > LOGO_MAX || !LOGO_PATTERN.test(value)
        ? "Enter a logo address starting with http:// or https://."
        : "";
    case "industry":
      return value.length > INDUSTRY_MAX ? `Industry must be at most ${INDUSTRY_MAX} characters.` : "";
    case "companySize":
      return value === "" || COMPANY_SIZES.includes(value) ? "" : "Select a valid company size.";
    case "description":
      return value.length > DESCRIPTION_MAX ? `Description must be at most ${DESCRIPTION_MAX} characters.` : "";
    case "location":
      return value.length > LOCATION_MAX ? `Location must be at most ${LOCATION_MAX} characters.` : "";
    case "contactEmail":
      if (value === "") return "";
      return value.length > 254 || !EMAIL_PATTERN.test(value) ? "Enter a valid contact email address." : "";
    case "contactPhone":
      if (value === "") return "";
      return MOBILE_PATTERN.test(value) ? "" : "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9.";
    default:
      return "";
  }
}

// Employer registration. Same rules as student registration for the shared fields.
// Only these fields are read, so a role, a company status or any extra field in the request is ignored.
export function validateEmployerRegistration(body) {
  const input = body && typeof body === "object" ? body : {};

  const values = {
    fullName: text(input.fullName).replace(/\s+/g, " "),
    email: text(input.email).toLowerCase(),
    phone: text(input.phone),
    companyName: text(input.companyName).replace(/\s+/g, " "),
    password: typeof input.password === "string" ? input.password : "",
    confirmPassword: typeof input.confirmPassword === "string" ? input.confirmPassword : "",
  };

  const errors = {};

  if (!values.fullName) errors.fullName = "Full name is required.";
  else if (values.fullName.length < 2 || values.fullName.length > 100 || !NAME_PATTERN.test(values.fullName)) {
    errors.fullName = "Enter your full name using letters only.";
  }

  if (!values.email) errors.email = "Work email is required.";
  else if (values.email.length > 254 || !EMAIL_PATTERN.test(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.phone) errors.phone = "Mobile number is required.";
  else if (!MOBILE_PATTERN.test(values.phone)) {
    errors.phone = "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9.";
  }

  const companyError = checkCompanyField("companyName", values.companyName);
  if (companyError) errors.companyName = companyError;

  if (!values.password) errors.password = "Password is required.";
  else if (values.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  } else if (values.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`;
  } else if (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
    errors.password = "Password must include at least one letter and one number.";
  }

  if (!values.confirmPassword) errors.confirmPassword = "Please confirm your password.";
  else if (values.confirmPassword !== values.password) errors.confirmPassword = "Passwords do not match.";

  return { values, errors };
}

// Company profile update. Only fields that are sent are changed. A field that employers may not
// edit (owner, slug, logo, verificationStatus, anything else) makes the whole request fail.
export function validateCompanyUpdate(body) {
  const errors = {};
  const values = {};

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { values, errors: { form: "Send the company details as a JSON object." } };
  }

  const forbidden = Object.keys(body).filter((key) => !EDITABLE_FIELDS.includes(key));
  if (forbidden.length > 0) {
    errors.form = `These fields cannot be changed: ${forbidden.join(", ")}.`;
    return { values, errors };
  }

  for (const name of EDITABLE_FIELDS) {
    if (body[name] === undefined) continue;
    if (typeof body[name] !== "string") {
      errors[name] = "This field must be text.";
      continue;
    }
    const value = name === "companyName" ? text(body[name]).replace(/\s+/g, " ") : text(body[name]);
    const message = checkCompanyField(name, value);
    if (message) errors[name] = message;
    else values[name] = name === "contactEmail" ? value.toLowerCase() : value;
  }

  if (Object.keys(errors).length === 0 && Object.keys(values).length === 0) {
    errors.form = "Send at least one field to update.";
  }

  return { values, errors };
}