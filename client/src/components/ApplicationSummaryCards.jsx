import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, GraduationCap } from "lucide-react";
import { listMyApplications } from "../services/applicationService.js";
import { listMyInternshipApplications } from "../services/internshipApplicationService.js";
import { isCanceled } from "../utils/apiError.js";

const cardIcon = "inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand";

// null = loading, undefined = could not load, number = the real count from the backend
function countText(count, noun) {
  if (count === null) return "Loading...";
  if (count === undefined) return `See the ${noun} you have applied for.`;
  if (count === 0) return `You have not applied for any ${noun.slice(0, -1)} yet.`;
  return `${count} ${count === 1 ? "application" : "applications"} in total, including any you withdrew.`;
}

// Two dashboard cards that count job applications and internship applications separately.
// Each links to its own tab of My Applications.
export default function ApplicationSummaryCards() {
  const [jobCount, setJobCount] = useState(null);
  const [internshipCount, setInternshipCount] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    listMyApplications({ limit: 1 }, controller.signal)
      .then((data) => setJobCount(data.pagination.total))
      .catch((error) => {
        if (!isCanceled(error)) setJobCount(undefined);
      });
    listMyInternshipApplications({ limit: 1 }, controller.signal)
      .then((data) => setInternshipCount(data.pagination.total))
      .catch((error) => {
        if (!isCanceled(error)) setInternshipCount(undefined);
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <Link to="/my-applications" className="card card-hover block p-5">
        <span className={cardIcon}>
          <ClipboardList className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="mt-4 font-bold text-navy">Job applications</p>
        <p className="mt-1 text-sm text-slate-600">{countText(jobCount, "jobs")}</p>
      </Link>
      <Link to="/my-applications?type=internships" className="card card-hover block p-5">
        <span className={cardIcon}>
          <GraduationCap className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="mt-4 font-bold text-navy">Internship applications</p>
        <p className="mt-1 text-sm text-slate-600">{countText(internshipCount, "internships")}</p>
      </Link>
    </>
  );
}