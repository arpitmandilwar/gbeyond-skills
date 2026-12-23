import { applyToJob, getApplication, listMyApplications, withdrawApplication } from "../services/applicationService.js";
import {
  applyToInternship,
  getInternshipApplication,
  listMyInternshipApplications,
  withdrawInternshipApplication,
} from "../services/internshipApplicationService.js";

// Everything that differs between job applications and internship applications, in one place.
// The pages and components take a "kind" ("job" or "internship") and look the rest up here.
export const KINDS = {
  job: {
    noun: "job",
    nouns: "jobs",
    // The listing a job application belongs to (the other kind uses a different property name).
    target: (application) => application.job,
    // Finds this student's existing application for one listing, or null.
    findOwn: (id, signal) => listMyApplications({ job: id, limit: 1 }, signal),
    apply: applyToJob,
    list: listMyApplications,
    get: getApplication,
    withdraw: withdrawApplication,
    listingPath: (slug) => `/jobs/${slug}`,
    detailsPath: (id) => `/my-applications/${id}`,
    listPath: "/my-applications",
    viewLabel: "View Job",
    pitch: "Tell the employer why you are a good fit for this role.",
  },
  internship: {
    noun: "internship",
    nouns: "internships",
    target: (application) => application.internship,
    findOwn: (id, signal) => listMyInternshipApplications({ internship: id, limit: 1 }, signal),
    apply: applyToInternship,
    list: listMyInternshipApplications,
    get: getInternshipApplication,
    withdraw: withdrawInternshipApplication,
    listingPath: (slug) => `/internships/${slug}`,
    detailsPath: (id) => `/my-applications/internships/${id}`,
    listPath: "/my-applications?type=internships",
    viewLabel: "View Internship",
    pitch: "Tell the employer why you are a good fit for this internship.",
  },
};