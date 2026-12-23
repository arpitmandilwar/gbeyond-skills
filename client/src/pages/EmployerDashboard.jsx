import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Building2, CheckCircle2, ClipboardList, Clock, GraduationCap, Lock, Pencil, Plus, XCircle } from "lucide-react";
import CompanyCompletion from "../components/CompanyCompletion.jsx";
import CompanyLogo from "../components/CompanyLogo.jsx";
import EmployerLayout from "../components/EmployerLayout.jsx";
import ModerationUpdates from "../components/ModerationUpdates.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import VerificationBadge from "../components/VerificationBadge.jsx";
import VerificationNotice from "../components/VerificationNotice.jsx";
import useAuth from "../hooks/useAuth.js";
import { getEmployerDashboard } from "../services/employerService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { formatDate } from "../utils/profile.js";

const cardIcon = "inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand";

export default function EmployerDashboard() {
  const { user } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } or { key, error }

  const requestKey = JSON.stringify([retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    getEmployerDashboard(controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error) => {
        if (!isCanceled(error)) setResult({ key: requestKey, error: describeApiError(error) });
      });
    return () => controller.abort();
  }, [requestKey]);

  const current = result !== null && result.key === requestKey ? result : null;
  const company = current?.data?.company ?? null;
  const firstName = user.fullName.split(" ")[0];

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading your dashboard...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load your dashboard">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else if (!company) {
    body = (
      <StatusMessage variant="info" title="Set up your company profile">
        Your account does not have a company profile yet.{" "}
        <Link to="/employer/company-profile" className="font-semibold text-brand hover:underline">
          Create it now
        </Link>
        .
      </StatusMessage>
    );
  } else {
    const stats = current.data.stats;
    const statCards = [
      { label: "Total jobs", value: stats.jobsPosted, Icon: Briefcase },
      { label: "Total internships", value: stats.internshipsPosted, Icon: GraduationCap },
      { label: "Pending approval", value: stats.pendingApproval, Icon: Clock },
      { label: "Approved listings", value: stats.approvedListings, Icon: CheckCircle2 },
      { label: "Closed listings", value: stats.closedListings, Icon: Lock },
      { label: "Applications received", value: stats.applicationsReceived, Icon: ClipboardList },
    ];
    const applicationCards = [
      { label: "New applications", value: stats.newApplications, Icon: ClipboardList },
      { label: "Under review", value: stats.underReviewApplications, Icon: Clock },
      { label: "Shortlisted", value: stats.shortlistedApplications, Icon: CheckCircle2 },
      { label: "Rejected", value: stats.rejectedApplications, Icon: XCircle },
    ];
    const quickActions = [
      { to: "/employer/jobs/new", label: "Post a Job", text: "Create a job and save it as a draft or submit it.", Icon: Plus },
      { to: "/employer/internships/new", label: "Post an Internship", text: "Create an internship for students.", Icon: Plus },
      { to: "/employer/jobs", label: "Manage Jobs", text: "Edit, search and close your jobs.", Icon: Briefcase },
      { to: "/employer/internships", label: "Manage Internships", text: "Edit, search and close your internships.", Icon: GraduationCap },
    ];
    body = (
      <>
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="card p-6">
            <div className="flex items-center gap-4">
              <CompanyLogo logo={company.logo} name={company.companyName} size="h-14 w-14" />
              <div className="min-w-0">
                <h2 className="break-words text-lg font-bold text-navy">{company.companyName}</h2>
                {company.location && <p className="break-words text-sm text-slate-600">{company.location}</p>}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-navy">Verification status</span>
              <VerificationBadge status={company.verificationStatus} />
            </div>
            <VerificationNotice company={company} />
          </div>

          <CompanyCompletion completion={company.profileCompletion} />
        </div>

        <ModerationUpdates updates={current.data.moderationUpdates} />

        <h2 className="mt-10 text-lg font-bold text-navy">Your listings</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {statCards.map(({ label, value, Icon }) => (
            <div key={label} className="card p-5">
              <span className={cardIcon}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-3xl font-extrabold text-navy">{value}</p>
              <p className="mt-1 text-sm text-slate-600">{label}</p>
            </div>
          ))}
        </div>
                <p className="mt-3 text-sm text-slate-500">These numbers are counted from your own jobs, internships and applications.</p>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-navy">Applications</h2>
          <Link to="/employer/applications" className="btn-secondary">
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            View all applications
          </Link>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {applicationCards.map(({ label, value, Icon }) => (
            <div key={label} className="card p-5">
              <span className={cardIcon}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-3xl font-extrabold text-navy">{value}</p>
              <p className="mt-1 text-sm text-slate-600">{label}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-10 text-lg font-bold text-navy">Quick actions</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {quickActions.map(({ to, label, text, Icon }) => (
            <Link key={to} to={to} className="card card-hover block p-5">
              <span className={cardIcon}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 font-bold text-navy">{label}</p>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </Link>
          ))}
          <Link to="/employer/company-profile" className="card card-hover block p-5">
            <span className={cardIcon}>
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-4 font-bold text-navy">Company profile</p>
            <p className="mt-1 text-sm text-slate-600">View and update your company details.</p>
          </Link>
        </div>
      </>
    );
  }

  return (
    <EmployerLayout
      eyebrow="Employer dashboard"
      title={`Welcome, ${firstName}!`}
      subtitle={company ? `Here is a summary of ${company.companyName} on GBeyond Skills.` : "Here is a summary of your employer account."}
      actions={
        <Link to="/employer/company-profile" className="btn-secondary w-full shrink-0 sm:w-auto">
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Edit Company Profile
        </Link>
      }
    >
      {body}

      <div className="card mt-10 p-6">
        <h2 className="text-lg font-bold text-navy">Account information</h2>
        <dl className="mt-4 divide-y divide-slate-100 text-sm">
          {[
            ["Name", user.fullName],
            ["Work email", user.email],
            ["Mobile number", user.phone || "Not added"],
            ["Account type", "Employer"],
            ["Member since", formatDate(user.createdAt)],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt className="text-slate-500">{label}</dt>
              <dd className="min-w-0 break-words text-right font-medium text-navy">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </EmployerLayout>
  );
}