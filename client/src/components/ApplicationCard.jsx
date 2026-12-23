import { Link } from "react-router-dom";
import { CalendarDays, MapPin, Timer } from "lucide-react";
import ApplicationStatusBadge from "./ApplicationStatusBadge.jsx";
import CompanyLogo from "./CompanyLogo.jsx";
import WithdrawControl from "./WithdrawControl.jsx";
import { KINDS } from "../utils/applicationKinds.js";
import { formatDuration, payLabel } from "../utils/internshipFormat.js";
import { formatDate } from "../utils/profile.js";

// One application, for both kinds. kind: "job" | "internship".
// onChanged({ type, text }) is called after a withdrawal so the list can reload.
export default function ApplicationCard({ kind, application, onChanged }) {
  const config = KINDS[kind];
  const target = config.target(application); // the job or internship, or null if it was deleted
  const isInternship = kind === "internship";

  return (
    <li className="card flex flex-col p-5">
      <div className="flex items-start gap-4">
        <CompanyLogo logo={target?.companyLogo} name={target?.companyName} />
        <div className="min-w-0">
          <h2 className="break-words text-lg font-bold text-navy">
            {target ? target.title : `This ${config.noun} is no longer available`}
          </h2>
          {target && <p className="break-words text-sm text-slate-600">{target.companyName}</p>}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <ApplicationStatusBadge status={application.status} />
        {target && !target.isOpen && (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
            {isInternship ? "Internship closed" : "Job closed"}
          </span>
        )}
        {isInternship && target && (
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${target.isPaid ? "bg-success-soft text-success" : "bg-amber-50 text-amber-800"}`}
          >
            {payLabel(target)}
          </span>
        )}
      </div>

      <ul className="mt-4 space-y-1.5 text-sm text-slate-600">
        {target && (
          <li className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="break-words">
              {target.location} · {target.workMode}
            </span>
          </li>
        )}
        {isInternship && target && (
          <li className="flex items-center gap-2">
            <Timer className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            {formatDuration(target)} · {target.internshipType}
          </li>
        )}
        <li className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          Applied on {formatDate(application.appliedAt)}
        </li>
        {application.withdrawnAt && (
          <li className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            Withdrawn on {formatDate(application.withdrawnAt)}
          </li>
        )}
      </ul>

      <div className="mt-5 flex-1" />
      <div className="grid gap-2 sm:grid-cols-2">
        {target?.isOpen && (
          <Link to={config.listingPath(target.slug)} className="btn-secondary">
            {config.viewLabel}
          </Link>
        )}
        <Link to={config.detailsPath(application.id)} className={`btn-primary ${target?.isOpen ? "" : "sm:col-span-2"}`}>
          View Application
        </Link>
      </div>
      {application.canWithdraw && (
        <div className="mt-3">
          <WithdrawControl kind={kind} application={application} onChanged={onChanged} />
        </div>
      )}
    </li>
  );
}