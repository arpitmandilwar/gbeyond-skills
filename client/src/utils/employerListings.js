import { buildInternshipPayload, emptyInternshipForm, internshipToForm, validateInternshipForm } from "./internshipForm.js";
import { buildJobPayload, emptyJobForm, jobToForm, validateJobForm } from "./jobForm.js";

// These fields come from the employer's company or are made by the server, so the form never sends them.
const LOCKED = ["slug", "companyName", "companyLogo"];
const without = (object, keys) => Object.fromEntries(Object.entries(object).filter(([key]) => !keys.includes(key)));

export const STATUS_INFO = {
  draft: { label: "Draft", className: "bg-slate-100 text-slate-700" },
  pending: { label: "Pending approval", className: "bg-amber-50 text-amber-800" },
  approved: { label: "Approved", className: "bg-success-soft text-success" },
  rejected: { label: "Rejected", className: "bg-red-50 text-red-700" },
  closed: { label: "Closed", className: "bg-slate-200 text-slate-700" },
};
export const STATUS_ORDER = ["draft", "pending", "approved", "rejected", "closed"];

// One description of a job and of an internship, so the list, the form and the editor work for both.
export const KINDS = {
  job: {
    noun: "job",
    Noun: "Job",
    plural: "jobs",
    heading: "My Jobs",
    path: "/employer/jobs",
    empty: emptyJobForm,
    toForm: jobToForm,
    build: buildJobPayload,
    validate: validateJobForm,
  },
  internship: {
    noun: "internship",
    Noun: "Internship",
    plural: "internships",
    heading: "My Internships",
    path: "/employer/internships",
    empty: emptyInternshipForm,
    toForm: internshipToForm,
    build: buildInternshipPayload,
    validate: validateInternshipForm,
  },
};

export const startingForm = (kind, companyName) => ({ ...KINDS[kind].empty, companyName });

export const formFromListing = (kind, listing, companyName) => ({ ...KINDS[kind].toForm(listing), slug: "", companyLogo: "", companyName });

// The request body: the admin payload without the locked fields, plus what the employer wants to do.
export const payloadFor = (kind, values, action) => ({ ...without(KINDS[kind].build(values), LOCKED), action });

// Quick checks for fast feedback. The server repeats every rule and has the final say.
export function validateListing(kind, values) {
  return without(KINDS[kind].validate(values), LOCKED);
}