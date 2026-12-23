import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, CalendarClock, Clock, ExternalLink, MapPin, Timer, Users, Wallet } from "lucide-react";
import DiscoverNav from "../components/DiscoverNav.jsx";
import EmptyState from "../components/EmptyState.jsx";
import InternshipApplyPanel from "../components/InternshipApplyPanel.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { getInternship } from "../services/internshipService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { formatDuration, formatStipend, payLabel } from "../utils/internshipFormat.js";
import { deadlineInfo } from "../utils/jobFormat.js";
import { postedAgo } from "../utils/opportunity.js";
import { formatDate } from "../utils/profile.js";

function Fact({ Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words text-sm font-medium text-navy">{children}</dd>
      </div>
    </div>
  );
}

function BulletSection({ title, items }) {
  if (!items || items.length === 0) return null;
  return (
    <section className="card p-6">
      <h2 className="text-lg font-bold text-navy">{title}</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-700">
        {items.map((item) => (
          <li key={item} className="break-words">
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function InternshipView({ job }) {
  const deadline = deadlineInfo(job.applicationDeadline);
  const stipend = formatStipend(job);
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-6">
        <div className="flex items-start gap-4">
          {job.companyLogo && !logoFailed ? (
            <img
              src={job.companyLogo}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1"
            />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-2xl font-bold text-brand" aria-hidden="true">
              {job.companyName.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="break-words text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">{job.title}</h1>
            <p className="mt-1 text-lg text-slate-600">{job.companyName}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${job.isPaid ? "bg-success-soft text-success" : "bg-amber-50 text-amber-800"}`}>{payLabel(job)}</span>
              <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">{job.internshipType}</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{job.workMode}</span>
            </div>
          </div>
        </div>

        {/* On small screens the apply box is below the internship, so this button scrolls down to it. */}
        <a href="#apply" className="btn-primary w-full sm:w-auto lg:hidden">
          Apply Now
        </a>

        <section className="card p-6">
          <h2 className="text-lg font-bold text-navy">About this internship</h2>
          <p className="mt-3 whitespace-pre-line break-words text-slate-700">{job.description}</p>
        </section>

        <BulletSection title="Responsibilities" items={job.responsibilities} />
        <BulletSection title="Requirements" items={job.requirements} />

        {job.requiredSkills.length > 0 && (
          <section className="card p-6">
            <h2 className="text-lg font-bold text-navy">Required skills</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {job.requiredSkills.map((skill) => (
                <li key={skill} className="rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-brand">
                  {skill}
                </li>
              ))}
            </ul>
          </section>
        )}

        <BulletSection title="Benefits" items={job.benefits} />
      </div>

      <aside className="min-w-0">
        <div className="card space-y-5 p-6 lg:sticky lg:top-24">
          <dl className="space-y-4">
            <Fact Icon={MapPin} label="Location">{job.location}</Fact>
            <Fact Icon={Timer} label="Duration">{formatDuration(job)}</Fact>
            <Fact Icon={Wallet} label="Pay">
              {job.isPaid ? (stipend || "Paid (the amount has not been shared)") : "Unpaid internship"}
            </Fact>
            {job.startDate && <Fact Icon={CalendarClock} label="Start date">{formatDate(job.startDate)}</Fact>}
            <Fact Icon={CalendarDays} label="Posted">{postedAgo(job.postedAt)}</Fact>
            <Fact Icon={Users} label="Vacancies">{job.vacancies}</Fact>
            <Fact Icon={Clock} label="Application deadline">
              {formatDate(job.applicationDeadline)}
              <span className={`mt-0.5 block text-xs font-semibold ${deadline.urgent ? "text-red-700" : "text-success"}`}>{deadline.label}</span>
            </Fact>
          </dl>

          <div id="apply" className="scroll-mt-24 border-t border-slate-100 pt-5">
            <InternshipApplyPanel internship={job} />
          </div>

          {job.applicationUrl && (
            <div className="space-y-2 border-t border-slate-100 pt-5">
              <a href={job.applicationUrl} target="_blank" rel="noopener noreferrer nofollow" className="btn-secondary w-full">
                Apply on the company site
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
              <p className="text-xs text-slate-500">This link opens the employer's own website.</p>
            </div>
          )}
          <p className="text-xs text-slate-500">
            This listing was reviewed by GBeyond Skills for completeness only. We have not verified the employer, so check the details yourself before you apply, and never pay money to get an internship.
          </p>
        </div>
      </aside>
    </div>
  );
}

export default function InternshipDetails() {
  const { slug = "" } = useParams();
  const location = useLocation();
  const backTo = typeof location.state?.from === "string" && location.state.from.startsWith("/internships") ? location.state.from : "/internships";
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, job } | { key, notFound } | { key, error }

  const requestKey = JSON.stringify([slug, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    getInternship(slug, controller.signal)
      .then((data) => setResult({ key: requestKey, job: data.internship }))
      .catch((error) => {
        if (isCanceled(error)) return;
        if (error.response?.status === 404) setResult({ key: requestKey, notFound: true });
        else setResult({ key: requestKey, error: describeApiError(error) });
      });

    return () => controller.abort();
  }, [requestKey, slug]);

  const current = result !== null && result.key === requestKey ? result : null;

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading internship...
      </div>
    );
  } else if (current.notFound) {
    body = (
      <EmptyState
        title="This internship is not available"
        message="It may have been closed, it may have passed its deadline, or the link may be wrong."
      >
        <Link to="/internships" className="btn-primary">
          Browse all internships
        </Link>
      </EmptyState>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load this internship">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else {
    body = <InternshipView job={current.job} />;
  }

  return (
    <section className="section">
      <div className="container-page">
        <DiscoverNav />
        <Link to={backTo} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-brand hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to internships
        </Link>
        {body}
      </div>
    </section>
  );
}