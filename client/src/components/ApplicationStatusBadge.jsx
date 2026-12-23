import { statusInfo } from "../utils/application.js";

// The coloured label for an application status.
export default function ApplicationStatusBadge({ status }) {
  const { label, className } = statusInfo(status);
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}>
      <span className="sr-only">Status: </span>
      {label}
    </span>
  );
}