import { USER_STATUS_INFO } from "../utils/adminManagement.js";

// Whether an account is active or has been deactivated by an admin.
export default function UserStatusBadge({ status }) {
  const info = USER_STATUS_INFO[status] ?? { label: String(status), className: "bg-slate-100 text-slate-600" };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${info.className}`}>
      <span className="sr-only">Account status: </span>
      {info.label}
    </span>
  );
}