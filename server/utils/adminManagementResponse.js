import { isActiveUser } from "./adminManagementRules.js";

// Only these user fields are ever sent to the admin. Never the password hash.
export const ADMIN_USER_LIST_FIELDS = "fullName email role createdAt isActive";
export const ADMIN_USER_DETAIL_FIELDS = "fullName email phone role createdAt isActive deactivatedAt college degree graduationYear skills";

export const toAdminUser = (user) => ({
  id: String(user._id),
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  status: isActiveUser(user) ? "active" : "inactive",
});

export const toAdminUserDetail = (user, extra = {}) => ({
  ...toAdminUser(user),
  phone: user.phone || "",
  deactivatedAt: user.deactivatedAt ?? null,
  ...(user.role === "student"
    ? { college: user.college || "", degree: user.degree || "", graduationYear: user.graduationYear ?? null, skills: Array.from(user.skills ?? []) }
    : {}),
  ...extra,
});

export const ADMIN_COMPANY_LIST_FIELDS = "companyName slug logo contactEmail owner verificationStatus createdAt";

const owner = (user) =>
  user ? { id: String(user._id), fullName: user.fullName, email: user.email } : null;

export const toAdminCompany = (company, { ownerUser, totalJobs = 0, totalInternships = 0 }) => ({
  id: String(company._id),
  companyName: company.companyName,
  slug: company.slug,
  logo: company.logo || "",
  contactEmail: company.contactEmail || "",
  createdAt: company.createdAt,
  verificationStatus: company.verificationStatus,
  owner: owner(ownerUser),
  totalJobs,
  totalInternships,
});

export const toAdminCompanyDetail = (company, context, reviewer) => ({
  ...toAdminCompany(company, context),
  website: company.website || "",
  industry: company.industry || "",
  companySize: company.companySize || "",
  description: company.description || "",
  location: company.location || "",
  contactPhone: company.contactPhone || "",
  updatedAt: company.updatedAt,
  verificationReason: company.verificationReason || "",
  verificationReviewedAt: company.verificationReviewedAt ?? null,
  reviewedBy: reviewer ? { id: String(reviewer._id), fullName: reviewer.fullName } : null,
  ownerStatus: context.ownerUser ? (isActiveUser(context.ownerUser) ? "active" : "inactive") : null,
});