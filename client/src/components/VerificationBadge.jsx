const STATUS = {
  pending: { label: "Pending", className: "bg-amber-50 text-amber-800" },
  approved: { label: "Approved", className: "bg-success-soft text-success" },
  rejected: { label: "Rejected", className: "bg-red-50 text-red-700" },
};

// The verification status of a company, as set by the system. Employers cannot change it.
export default function VerificationBadge({ status }) {
  const info = STATUS[status] ?? { label: String(status), className: "bg-slate-100 text-slate-600" };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${info.className}`}>
      <span className="sr-only">Verification status: </span>
      {info.label}
    </span>
  );
}