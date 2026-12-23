import crypto from "node:crypto";

export const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"];
export const VERIFICATION_STATUSES = ["pending", "approved", "rejected"];
export const DEFAULT_VERIFICATION_STATUS = "pending";

export const COMPANY_NAME_MIN = 2;
export const COMPANY_NAME_MAX = 120;
export const INDUSTRY_MAX = 80;
export const DESCRIPTION_MAX = 2000;
export const LOCATION_MAX = 120;
export const WEBSITE_MAX = 300;
export const LOGO_MAX = 500;

export const WEBSITE_PATTERN = /^https?:\/\/[^\s]+\.[^\s]{2,}$/i;
// A logo is a web address of an image, like the company logos of jobs and internships.
export const LOGO_PATTERN = /^https?:\/\/[^\s]+$/i;
export const OBJECT_ID = /^[a-f0-9]{24}$/i;

// "Acme Pvt. Ltd." -> "acme-pvt-ltd". Letters and numbers from any language are kept.
export function slugify(name) {
  const base = String(name)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return base || "company";
}

// The slug is only set when a company is created and never changes afterwards, so links stay stable.
export const withRandomSuffix = (slug) => `${slug}-${crypto.randomBytes(3).toString("hex")}`;

// Fields an employer may edit. Everything else (owner, slug, verificationStatus) is refused.
export const EDITABLE_FIELDS = [
  "companyName",
  "logo",
  "website",
  "industry",
  "companySize",
  "description",
  "location",
  "contactEmail",
  "contactPhone",
];

// Profile completion. Required details count double, optional details count once.
export const REQUIRED_COMPLETION_FIELDS = [
  ["companyName", "Company name"],
  ["description", "Description"],
  ["location", "Location"],
  ["contactEmail", "Contact email"],
  ["contactPhone", "Contact phone"],
];
export const OPTIONAL_COMPLETION_FIELDS = [
  ["logo", "Company logo"],
  ["website", "Website"],
  ["industry", "Industry"],
  ["companySize", "Company size"],
];
const REQUIRED_WEIGHT = 2;
const OPTIONAL_WEIGHT = 1;

const isEmpty = (company, key) => !String(company[key] ?? "").trim();

export function getCompanyCompletion(company) {
  const missingRequired = REQUIRED_COMPLETION_FIELDS.filter(([key]) => isEmpty(company, key)).map(([, label]) => label);
  const missingOptional = OPTIONAL_COMPLETION_FIELDS.filter(([key]) => isEmpty(company, key)).map(([, label]) => label);

  const total = REQUIRED_COMPLETION_FIELDS.length * REQUIRED_WEIGHT + OPTIONAL_COMPLETION_FIELDS.length * OPTIONAL_WEIGHT;
  const lost = missingRequired.length * REQUIRED_WEIGHT + missingOptional.length * OPTIONAL_WEIGHT;
  const percent = Math.round(((total - lost) / total) * 100);

  return { percent, missing: [...missingRequired, ...missingOptional], missingRequired, missingOptional };
}