import { useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Clock, MapPin, Timer, Users, Wallet } from "lucide-react";
import { formatDuration, formatStipend, payLabel } from "../utils/internshipFormat.js";
import { deadlineInfo, formatExperience, formatSalary } from "../utils/jobFormat.js";
import { postedLabel } from "../utils/opportunity.js";
import { formatDate } from "../utils/profile.js";

function CompanyLogo({ item }) {
  const [failed, setFailed] = useState(false);
  if (item.companyLogo && !failed) {
    return (
      <img
        src={item.companyLogo}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1"
      />
    );
  }
  return (
    <span
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-lg font-bold text-brand"
      aria-hidden="true"
    >
      {item.companyName.slice(0, 1).toUpperCase()}
    </span>
  );
}

const pill = "rounded-full px-2.5 py-1 text-xs font-semibold";

function Fact({ Icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      <span className="break-words">{children}</span>
    </li>
  );
}

// One card for both real jobs and internships, so the two lists look and behave the same.
// kind: "job" | "internship". from: the list address, so the details page can link back to it.
export default function ListingCard({ kind, item, from }) {
  const isJob = kind === "job";
  const deadline = deadlineInfo(item.applicationDeadline);
  const href = `/${isJob ? "jobs" : "internships"}/${item.slug}`;
  const money = isJob ? formatSalary(item) : formatStipend(item);
  const posted = postedLabel(item.postedAt);

  return (
    <li className="card card-hover flex flex-col p-5">
      <div className="flex items-start gap-4">
        <CompanyLogo item={item} />
        <div className="min-w-0">
          <h2 className="break-words text-lg font-bold text-navy">{item.title}</h2>
          <p className="break-words text-sm text-slate-600">{item.companyName}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {isJob ? (
          <>
            <span className={`${pill} bg-brand-soft text-brand`}>{item.employmentType}</span>
            <span className={`${pill} bg-slate-100 text-slate-600`}>{item.workMode}</span>
            <span className={`${pill} bg-slate-100 text-slate-600`}>{item.experienceLevel}</span>
          </>
        ) : (
          <>
            <span className={`${pill} ${item.isPaid ? "bg-success-soft text-success" : "bg-amber-50 text-amber-800"}`}>{payLabel(item)}</span>
            <span className={`${pill} bg-brand-soft text-brand`}>{item.internshipType}</span>
            <span className={`${pill} bg-slate-100 text-slate-600`}>{item.workMode}</span>
          </>
        )}
      </div>

      <p className="mt-4 text-sm text-slate-600">{item.summary}</p>

      <ul className="mt-4 space-y-1.5 text-sm text-slate-600">
        <Fact Icon={MapPin}>{item.location}</Fact>
        {isJob ? (
          <>
            <Fact Icon={Briefcase}>{formatExperience(item)}</Fact>
            {money && <Fact Icon={Wallet}>{money}</Fact>}
          </>
        ) : (
          <>
            <Fact Icon={Timer}>{formatDuration(item)}</Fact>
            <Fact Icon={Wallet}>{item.isPaid ? money || "Paid (amount not shared)" : "Unpaid internship"}</Fact>
          </>
        )}
        <Fact Icon={Users}>
          {item.vacancies} {item.vacancies === 1 ? "vacancy" : "vacancies"}
        </Fact>
      </ul>

      {item.requiredSkills.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Required skills">
          {item.requiredSkills.map((skill) => (
            <li key={skill} className="rounded-md border border-slate-200 px-2 py-0.5 text-xs text-slate-600">
              {skill}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 flex-1" />
      {posted && <p className="text-xs text-slate-500">{posted}</p>}
      <p className={`mt-1 flex items-center gap-2 text-sm font-medium ${deadline.urgent ? "text-red-700" : "text-slate-600"}`}>
        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
        {deadline.label} · Apply by {formatDate(item.applicationDeadline)}
      </p>
      <Link to={href} state={{ from }} className="btn-primary mt-4 w-full">
        View Details
      </Link>
    </li>
  );
}