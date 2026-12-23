import { allowedNextStatuses } from "./employerApplicationRules.js";

// The applicant as an employer sees it: name and email only. No password, phone, address, role or id.
const toApplicant = (student) =>
  student && typeof student === "object"
    ? { fullName: student.fullName || "Applicant", email: student.email || "" }
    : { fullName: "Deleted account", email: "" };

// The opportunity (job or internship) the application is for. A deleted one shows up as null.
const toOpportunity = (item) =>
  item && typeof item === "object" && item.title
    ? { id: String(item._id), title: item.title, companyName: item.companyName || "" }
    : null;

// One row of the list. No cover letter and no resume link: those only appear on the detail page.
export const toEmployerApplication = (application, { type, student, opportunity }) => ({
  id: String(application._id),
  type,
  status: application.status,
  appliedAt: application.appliedAt,
  applicant: toApplicant(student),
  opportunity: toOpportunity(opportunity),
});

export const toEmployerApplicationDetail = (application, context) => ({
  ...toEmployerApplication(application, context),
  coverLetter: application.coverLetter,
  resumeUrl: application.resumeUrl || "",
  withdrawnAt: application.withdrawnAt ?? null,
  updatedAt: application.updatedAt,
  allowedStatuses: allowedNextStatuses(application.status),
});