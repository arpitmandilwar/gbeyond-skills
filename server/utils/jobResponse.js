import { isJobLive, toDateString } from "./jobRules.js";

const SNIPPET_LENGTH = 180;

const snippet = (text) => {
  const flat = String(text ?? "").replace(/\s+/g, " ").trim();
  return flat.length > SNIPPET_LENGTH ? `${flat.slice(0, SNIPPET_LENGTH).trimEnd()}...` : flat;
};

// What the public listing sends. No moderation fields, no creator.
export const PUBLIC_LIST_FIELDS =
  "slug title companyName companyLogo description requiredSkills location workMode employmentType experienceLevel minExperience maxExperience salaryMin salaryMax salaryCurrency applicationDeadline vacancies createdAt";

export const toPublicJobSummary = (job) => ({
  slug: job.slug,
  title: job.title,
  companyName: job.companyName,
  companyLogo: job.companyLogo || "",
  summary: snippet(job.description),
  requiredSkills: (job.requiredSkills ?? []).slice(0, 6),
  location: job.location,
  workMode: job.workMode,
  employmentType: job.employmentType,
  experienceLevel: job.experienceLevel,
  minExperience: job.minExperience ?? 0,
  maxExperience: job.maxExperience ?? null,
  salaryMin: job.salaryMin ?? null,
  salaryMax: job.salaryMax ?? null,
  salaryCurrency: job.salaryCurrency,
  applicationDeadline: job.applicationDeadline,
  vacancies: job.vacancies,
  postedAt: job.createdAt,
});

// Complete public details. Still no status, isPublished, moderationNote, reviewer or creator.
export const PUBLIC_DETAIL_FIELDS = `${PUBLIC_LIST_FIELDS} responsibilities requirements applicationUrl benefits`;

export const toPublicJobDetail = (job) => ({
  ...toPublicJobSummary(job),
  id: String(job._id),
  description: job.description,
  responsibilities: job.responsibilities ?? [],
  requirements: job.requirements ?? [],
  requiredSkills: job.requiredSkills ?? [],
  benefits: job.benefits ?? [],
  applicationUrl: job.applicationUrl || "",
});

export const toAdminJobSummary = (job) => ({
  id: String(job._id),
  slug: job.slug,
  title: job.title,
  companyName: job.companyName,
  location: job.location,
  workMode: job.workMode,
  employmentType: job.employmentType,
  experienceLevel: job.experienceLevel,
  vacancies: job.vacancies,
  status: job.status,
  isPublished: Boolean(job.isPublished),
  applicationDeadline: job.applicationDeadline,
  isExpired: new Date(job.applicationDeadline) < new Date(),
  isLive: isJobLive(job),
  moderationNote: job.moderationNote ?? "",
  createdAt: job.createdAt,
  updatedAt: job.updatedAt,
});

export const toAdminJobDetail = (job) => ({
  ...toAdminJobSummary(job),
  companyLogo: job.companyLogo || "",
  description: job.description,
  responsibilities: job.responsibilities ?? [],
  requirements: job.requirements ?? [],
  requiredSkills: job.requiredSkills ?? [],
  minExperience: job.minExperience ?? 0,
  maxExperience: job.maxExperience ?? null,
  salaryMin: job.salaryMin ?? null,
  salaryMax: job.salaryMax ?? null,
  salaryCurrency: job.salaryCurrency,
  applicationDeadlineDate: toDateString(job.applicationDeadline),
  applicationUrl: job.applicationUrl || "",
  benefits: job.benefits ?? [],
  reviewedAt: job.reviewedAt ?? null,
});