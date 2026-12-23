import { canWithdraw } from "./applicationRules.js";
import { isJobLive } from "./jobRules.js";

// The only job fields an application response needs. No moderation fields, no creator.
export const APPLICATION_JOB_FIELDS =
  "slug title companyName companyLogo location workMode employmentType experienceLevel applicationDeadline status isPublished";

// The job as the student sees it. isOpen says whether the public job page still works.
// A job that was deleted shows up as null.
const toApplicationJob = (job) =>
  job && typeof job === "object" && job.title
    ? {
        id: String(job._id),
        slug: job.slug,
        title: job.title,
        companyName: job.companyName,
        companyLogo: job.companyLogo || "",
        location: job.location,
        workMode: job.workMode,
        employmentType: job.employmentType,
        experienceLevel: job.experienceLevel,
        applicationDeadline: job.applicationDeadline,
        isOpen: isJobLive(job),
      }
    : null;

// "student" is never included. A student only ever sees their own applications.
export const toApplication = (application) => ({
  id: String(application._id),
  status: application.status,
  appliedAt: application.appliedAt,
  withdrawnAt: application.withdrawnAt ?? null,
  canWithdraw: canWithdraw(application.status),
  jobId: String(application.job?._id ?? application.job),
  job: toApplicationJob(application.job),
});

export const toApplicationDetail = (application) => ({
  ...toApplication(application),
  coverLetter: application.coverLetter,
  resumeUrl: application.resumeUrl || "",
  updatedAt: application.updatedAt,
});