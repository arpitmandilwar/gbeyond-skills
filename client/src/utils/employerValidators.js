import { NAME_PATTERN, isValidEmail, isValidIndianMobile, validateEmail, validateNewPassword } from "./validators.js";

export const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"];
export const COMPANY_NAME_MIN = 2;
export const COMPANY_NAME_MAX = 120;
export const DESCRIPTION_MAX = 2000;

export const LOGO_MAX = 500;
const LOGO_PATTERN = /^https?:\/\/[^\s]+$/i;

const WEBSITE_PATTERN = /^https?:\/\/[^\s]+\.[^\s]{2,}$/i;

// Keeps only fields that have an error message.
const collectErrors = (checks) => Object.fromEntries(Object.entries(checks).filter(([, message]) => message));

function validateCompanyName(value) {
  const name = value.trim();
  if (!name) return "Company name is required.";
  if (name.length < COMPANY_NAME_MIN || name.length > COMPANY_NAME_MAX) {
    return `Company name must be between ${COMPANY_NAME_MIN} and ${COMPANY_NAME_MAX} characters.`;
  }
  return "";
}

// Employer registration form. Keys follow the order of the fields on the page.
export function validateEmployerRegistration(values) {
  const fullName = values.fullName.trim();
  const mobile = values.mobile.trim();

  let fullNameError = "";
  if (!fullName) fullNameError = "Full name is required.";
  else if (fullName.length < 2 || !NAME_PATTERN.test(fullName)) fullNameError = "Enter your full name using letters only.";

  let emailError = validateEmail(values.email);
  if (emailError === "Email address is required.") emailError = "Work email is required.";

  let mobileError = "";
  if (!mobile) mobileError = "Mobile number is required.";
  else if (!isValidIndianMobile(mobile)) mobileError = "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9.";

  let confirmError = "";
  if (!values.confirmPassword) confirmError = "Please confirm your password.";
  else if (values.confirmPassword !== values.password) confirmError = "Passwords do not match.";

  return collectErrors({
    fullName: fullNameError,
    email: emailError,
    mobile: mobileError,
    companyName: validateCompanyName(values.companyName),
    password: validateNewPassword(values.password),
    confirmPassword: confirmError,
    acceptedTerms: values.acceptedTerms ? "" : "You must accept the Terms and Conditions to create an account.",
  });
}

// Company profile form. Every field except the name is optional.
export function validateCompanyForm(values) {
  const website = values.website.trim();
  const logo = (values.logo ?? "").trim();
  const contactEmail = values.contactEmail.trim();
  const contactPhone = values.contactPhone.trim();

  return collectErrors({
    companyName: validateCompanyName(values.companyName),
    website: website && (website.length > 300 || !WEBSITE_PATTERN.test(website)) ? "Enter a website address starting with http:// or https://." : "",
    logo: logo && (logo.length > LOGO_MAX || !LOGO_PATTERN.test(logo)) ? "Enter a logo address starting with http:// or https://." : "",
    industry: values.industry.trim().length > 80 ? "Industry must be at most 80 characters." : "",
    companySize: !values.companySize || COMPANY_SIZES.includes(values.companySize) ? "" : "Select a valid company size.",
    description: values.description.trim().length > DESCRIPTION_MAX ? `Description must be at most ${DESCRIPTION_MAX} characters.` : "",
    location: values.location.trim().length > 120 ? "Location must be at most 120 characters." : "",
    contactEmail: contactEmail && !isValidEmail(contactEmail) ? "Enter a valid contact email address." : "",
    contactPhone: contactPhone && !isValidIndianMobile(contactPhone) ? "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9." : "",
  });
}