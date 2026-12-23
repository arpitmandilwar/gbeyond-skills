import { getCompanyCompletion } from "./companyRules.js";

// The company as its owner sees it. The owner's ID is never included.
export const toCompany = (company) => ({
  id: String(company._id),
  companyName: company.companyName,
  slug: company.slug,
  logo: company.logo || "",
  website: company.website || "",
  industry: company.industry || "",
  companySize: company.companySize || "",
  description: company.description || "",
  location: company.location || "",
  contactEmail: company.contactEmail || "",
  contactPhone: company.contactPhone || "",
  verificationStatus: company.verificationStatus,
  // Shown to the owner so a rejected company can see why. Set only by an admin.
  verificationReason: company.verificationStatus === "rejected" ? company.verificationReason || "" : "",
  verificationReviewedAt: company.verificationReviewedAt ?? null,
  profileCompletion: getCompanyCompletion(company),
  createdAt: company.createdAt,
  updatedAt: company.updatedAt,
});