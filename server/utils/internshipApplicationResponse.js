import { canWithdraw } from "./applicationRules.js";
import { isInternshipLive } from "./internshipRules.js";

// The only internship fields an application response needs. No moderation fields, no creator.
export const APPLICATION_INTERNSHIP_FIELDS =
  "slug title companyName companyLogo location workMode internshipType duration durationUnit isPaid stipendAmount stipendCurrency applicationDeadline status isPublished";

// The internship as the student sees it. isOpen says whether the public page still works.
// An internship that was deleted shows up as null. A stipend is only sent for a paid internship.
const toApplicationInternship = (item) =>
  item && typeof item === "object" && item.title
    ? {
        id: String(item._id),
        slug: item.slug,
        title: item.title,
        companyName: item.companyName,
        companyLogo: item.companyLogo || "",
        location: item.location,
        workMode: item.workMode,
        internshipType: item.internshipType,
        duration: item.duration,
        durationUnit: item.durationUnit,
        isPaid: Boolean(item.isPaid),
        stipendAmount: item.isPaid && item.stipendAmount != null ? item.stipendAmount : null,
        stipendCurrency: item.stipendCurrency,
        applicationDeadline: item.applicationDeadline,
        isOpen: isInternshipLive(item),
      }
    : null;

// "student" is never included. A student only ever sees their own applications.
export const toInternshipApplication = (application) => ({
  id: String(application._id),
  status: application.status,
  appliedAt: application.appliedAt,
  withdrawnAt: application.withdrawnAt ?? null,
  canWithdraw: canWithdraw(application.status),
  internshipId: String(application.internship?._id ?? application.internship),
  internship: toApplicationInternship(application.internship),
});

export const toInternshipApplicationDetail = (application) => ({
  ...toInternshipApplication(application),
  coverLetter: application.coverLetter,
  resumeUrl: application.resumeUrl || "",
  updatedAt: application.updatedAt,
});