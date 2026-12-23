// Display helpers shared by the job pages.

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// Indian calendar day number, so "today" means the same thing for everyone.
const istDay = (date) => Math.floor((new Date(date).getTime() + IST_OFFSET_MS) / DAY_MS);

export function formatSalary(job) {
  const { salaryMin, salaryMax, salaryCurrency } = job;
  if (salaryMin == null && salaryMax == null) return "";
  const money = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: salaryCurrency || "INR",
      maximumFractionDigits: 0,
    }).format(value);
  if (salaryMin != null && salaryMax != null) return salaryMin === salaryMax ? money(salaryMin) : `${money(salaryMin)} – ${money(salaryMax)}`;
  return salaryMin != null ? `From ${money(salaryMin)}` : `Up to ${money(salaryMax)}`;
}

export function formatExperience(job) {
  const min = job.minExperience ?? 0;
  const max = job.maxExperience ?? null;
  const years = (n) => `${n} ${n === 1 ? "year" : "years"}`;
  if (max === null) return min === 0 ? "No minimum experience" : `${years(min)}+`;
  if (min === max) return years(min);
  return `${min}–${max} years`;
}

// { label, expired, urgent } for an application deadline.
export function deadlineInfo(deadline) {
  const date = new Date(deadline);
  if (!deadline || Number.isNaN(date.getTime())) return { label: "Deadline not available", expired: false, urgent: false };
  if (date.getTime() < Date.now()) return { label: "Applications closed", expired: true, urgent: false };
  const days = istDay(date) - istDay(new Date());
  if (days <= 0) return { label: "Closes today", expired: false, urgent: true };
  if (days === 1) return { label: "Closes tomorrow", expired: false, urgent: true };
  return { label: `${days} days left`, expired: false, urgent: days <= 7 };
}