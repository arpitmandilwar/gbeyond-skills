// What an admin sees about an application. Deliberately no cover letter, no resume link and no phone number:
// those are private to the student and the employer. Admins get the facts needed for oversight.
export const ADMIN_APPLICATION_LIST_FIELDS = "student job internship status appliedAt withdrawnAt";
export const ADMIN_APPLICATION_DETAIL_FIELDS = "student job internship status appliedAt withdrawnAt updatedAt";
export const ADMIN_STUDENT_LIST_FIELDS = "fullName email";
export const ADMIN_STUDENT_DETAIL_FIELDS = "fullName email college degree graduationYear";
export const ADMIN_OPPORTUNITY_LIST_FIELDS = "title companyName status isPublished";
export const ADMIN_OPPORTUNITY_DETAIL_FIELDS = "title companyName location status isPublished applicationDeadline createdBy";

const applicant = (student, detailed) =>
  student
    ? {
        id: String(student._id),
        fullName: student.fullName,
        email: student.email,
        ...(detailed ? { college: student.college || "", degree: student.degree || "", graduationYear: student.graduationYear ?? null } : {}),
      }
    : null;

const opportunity = (item, detailed) =>
  item
    ? {
        id: String(item._id),
        title: item.title,
        companyName: item.companyName,
        status: item.status,
        isPublished: Boolean(item.isPublished),
        ...(detailed ? { location: item.location || "", applicationDeadline: item.applicationDeadline ?? null } : {}),
      }
    : null;

export const toAdminApplication = (application, type, { student, item, detailed = false }) => ({
  id: String(application._id),
  type,
  status: application.status,
  appliedAt: application.appliedAt,
  withdrawnAt: application.withdrawnAt ?? null,
  applicant: applicant(student, detailed),
  opportunity: opportunity(item, detailed),
  ...(detailed ? { updatedAt: application.updatedAt ?? null } : {}),
});