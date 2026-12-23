import { STATUS_INFO } from "../utils/employerListings.js";

// The workflow status of a job or an internship: draft, pending approval, approved, rejected or closed.
export default function ListingStatusBadge({ status }) {
  const info = STATUS_INFO[status] ?? { label: String(status), className: "bg-slate-100 text-slate-600" };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${info.className}`}>
      <span className="sr-only">Status: </span>
      {info.label}
    </span>
  );
}