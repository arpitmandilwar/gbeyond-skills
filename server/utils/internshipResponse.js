import { isInternshipLive, toDateString } from "./internshipRules.js";

const SNIPPET_LENGTH = 180;

const snippet = (text) => {
  const flat = String(text ?? "").replace(/\s+/g, " ").trim();
  return flat.length > SNIPPET_LENGTH ? `${flat.slice(0, SNIPPET_LENGTH).trimEnd()}...` : flat;
};

// What the public listing sends. No moderation fields, no creator.
export const PUBLIC_LIST_FIELDS =
  "slug title companyName companyLogo description requiredSkills location workMode duration durationUnit internshipType isPaid stipendAmount stipendCurrency applicationDeadline startDate vacancies createdAt";

// The stipend is only ever sent for a paid internship that has an amount.
const stipendOf = (item) => (item.isPaid && item.stipendAmount != null ? item.stipendAmount : null);

export const toPublicInternshipSummary = (item) => ({
  slug: item.slug,
  title: item.title,
  companyName: item.companyName,
  companyLogo: item.companyLogo || "",
  summary: snippet(item.description),
  requiredSkills: (item.requiredSkills ?? []).slice(0, 6),
  location: item.location,
  workMode: item.workMode,
  duration: item.duration,
  durationUnit: item.durationUnit,
  internshipType: item.internshipType,
  isPaid: Boolean(item.isPaid),
  stipendAmount: stipendOf(item),
  stipendCurrency: item.stipendCurrency,
  applicationDeadline: item.applicationDeadline,
  startDate: item.startDate ?? null,
  vacancies: item.vacancies,
  postedAt: item.createdAt,
});

// Complete public details. Still no status, isPublished, moderationNote, reviewer or creator.
export const PUBLIC_DETAIL_FIELDS = `${PUBLIC_LIST_FIELDS} responsibilities requirements applicationUrl benefits`;

export const toPublicInternshipDetail = (item) => ({
  ...toPublicInternshipSummary(item),
  id: String(item._id),
  description: item.description,
  responsibilities: item.responsibilities ?? [],
  requirements: item.requirements ?? [],
  requiredSkills: item.requiredSkills ?? [],
  benefits: item.benefits ?? [],
  applicationUrl: item.applicationUrl || "",
});

export const toAdminInternshipSummary = (item) => ({
  id: String(item._id),
  slug: item.slug,
  title: item.title,
  companyName: item.companyName,
  location: item.location,
  workMode: item.workMode,
  internshipType: item.internshipType,
  duration: item.duration,
  durationUnit: item.durationUnit,
  isPaid: Boolean(item.isPaid),
  stipendAmount: stipendOf(item),
  stipendCurrency: item.stipendCurrency,
  vacancies: item.vacancies,
  status: item.status,
  isPublished: Boolean(item.isPublished),
  applicationDeadline: item.applicationDeadline,
  isExpired: new Date(item.applicationDeadline) < new Date(),
  isLive: isInternshipLive(item),
  moderationNote: item.moderationNote ?? "",
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

export const toAdminInternshipDetail = (item) => ({
  ...toAdminInternshipSummary(item),
  companyLogo: item.companyLogo || "",
  description: item.description,
  responsibilities: item.responsibilities ?? [],
  requirements: item.requirements ?? [],
  requiredSkills: item.requiredSkills ?? [],
  applicationDeadlineDate: toDateString(item.applicationDeadline),
  startDate: item.startDate ?? null,
  startDateValue: item.startDate ? toDateString(item.startDate) : "",
  applicationUrl: item.applicationUrl || "",
  benefits: item.benefits ?? [],
  reviewedAt: item.reviewedAt ?? null,
});