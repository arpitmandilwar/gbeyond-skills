// Display helpers shared by the internship pages. The deadline label comes from jobFormat.js.

export const DURATION_OPTIONS = [
  { label: "Up to 1 month", value: "up-to-1-month" },
  { label: "1 to 3 months", value: "1-to-3-months" },
  { label: "3 to 6 months", value: "3-to-6-months" },
  { label: "More than 6 months", value: "over-6-months" },
];

export const PAY_OPTIONS = [
  { label: "Paid", value: "paid" },
  { label: "Unpaid", value: "unpaid" },
];

export function formatDuration(item) {
  const unit = item.durationUnit === "months" ? "month" : "week";
  return `${item.duration} ${unit}${item.duration === 1 ? "" : "s"}`;
}

// "Unpaid" or "Paid". The stipend is added only when the admin supplied an amount.
export const payLabel = (item) => (item.isPaid ? "Paid" : "Unpaid");

// The stipend is entered as a monthly amount. Returns "" when none was supplied.
export function formatStipend(item) {
  if (!item.isPaid || item.stipendAmount == null) return "";
  const amount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: item.stipendCurrency || "INR",
    maximumFractionDigits: 0,
  }).format(item.stipendAmount);
  return `${amount} per month`;
}