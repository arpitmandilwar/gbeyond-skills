import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, BookOpen, GraduationCap, Library, Pencil } from "lucide-react";
import ApplicationSummaryCards from "../components/ApplicationSummaryCards.jsx";
import DashboardLayout from "../components/DashboardLayout.jsx";
import useAuth from "../hooks/useAuth.js";
import { listMyEnrollments } from "../services/enrollmentService.js";
import { isCanceled } from "../utils/apiError.js";
import { formatDate, getProfileCompletion } from "../utils/profile.js";

const exploreCards = [
  { to: "/courses", label: "Explore Courses", text: "Browse the course catalogue.", Icon: BookOpen },
  { to: "/internships", label: "Explore Internships", text: "See internship listings.", Icon: GraduationCap },
  { to: "/jobs", label: "Explore Jobs", text: "See fresher job listings.", Icon: Briefcase },
];

const comingSoonCards = [];

const cardIcon =
  "inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand";

const SUMMARY_PAGE_SIZE = 50;

// summary: null = loading, undefined = could not load, otherwise { total, completed }
function enrolmentText(summary) {
  if (summary === null) return "Loading your courses...";
  if (summary === undefined) return "See the courses you have enrolled in.";
  if (summary.total === 0) return "You have not enrolled in any course yet.";
  const courses = `${summary.total} ${summary.total === 1 ? "course" : "courses"}`;
  // The completed count is only exact when all of the enrollments were loaded.
  if (summary.completed === null) return `You are enrolled in ${courses}.`;
  return `You are enrolled in ${courses} · ${summary.completed} completed.`;
}

export default function StudentDashboard() {
  const { user } = useAuth();
  // null = loading, undefined = could not load, otherwise the real numbers from the backend
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    listMyEnrollments({ limit: SUMMARY_PAGE_SIZE }, controller.signal)
      .then((data) => {
        const { total } = data.pagination;
        setSummary({
          total,
          completed:
            total <= SUMMARY_PAGE_SIZE
              ? data.enrollments.filter((item) => item.status === "completed").length
              : null,
        });
      })
      .catch((error) => {
        if (!isCanceled(error)) setSummary(undefined);
      });
    return () => controller.abort();
  }, []);

  const firstName = user.fullName.split(" ")[0];
  const { percent, missing } = getProfileCompletion(user);

  const accountInfo = [
    ["Email", user.email],
    ["Account type", "Student"],
    ["Member since", formatDate(user.createdAt)],
  ];

  return (
    <DashboardLayout
      eyebrow="Student dashboard"
      title={`Welcome, ${firstName}!`}
      subtitle="Here is a summary of your profile and some places to start."
      actions={
        <Link to="/profile" className="btn-secondary w-full shrink-0 sm:w-auto">
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Edit Profile
        </Link>
      }
    >
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-6">
          <div className="flex items-center gap-4">
            <span
              className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-navy text-xl font-bold text-white"
              aria-hidden="true"
            >
              {user.fullName.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h2 className="break-words text-lg font-bold text-navy">{user.fullName}</h2>
              <p className="break-words text-sm text-slate-600">
                {user.degree} · {user.college}
              </p>
              <p className="text-sm text-slate-500">Graduating {user.graduationYear}</p>
            </div>
          </div>

          <h3 className="mt-6 text-sm font-semibold text-navy">Skills</h3>
          {user.skills.length > 0 ? (
            <ul className="mt-2 flex flex-wrap gap-2">
              {user.skills.map((skill) => (
                <li key={skill} className="rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand">
                  {skill}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">You have not added any skills yet.</p>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-lg font-bold text-navy">Profile completion</h2>
            <span className="text-2xl font-extrabold text-navy">{percent}%</span>
          </div>
          <div
            className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Profile completion"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <div className="h-full rounded-full bg-success transition-all" style={{ width: `${percent}%` }} />
          </div>
          {missing.length > 0 ? (
            <p className="mt-4 text-sm text-slate-600">
              Still to add: <span className="font-medium text-navy">{missing.join(", ")}</span>.{" "}
              <Link to="/profile" className="font-semibold text-brand hover:underline">
                Complete your profile
              </Link>
            </p>
          ) : (
            <p className="mt-4 text-sm font-medium text-success">Your profile is complete.</p>
          )}
        </div>
      </div>

      <h2 className="mt-10 text-lg font-bold text-navy">Where to next?</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {exploreCards.map(({ to, label, text, Icon }) => (
          <Link key={to} to={to} className="card card-hover block p-5">
            <span className={cardIcon}>
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-4 font-bold text-navy">{label}</p>
            <p className="mt-1 text-sm text-slate-600">{text}</p>
          </Link>
        ))}

        <Link to="/my-learning" className="card card-hover block p-5">
          <span className={cardIcon}>
            <Library className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-bold text-navy">My Learning</p>
          <p className="mt-1 text-sm text-slate-600">{enrolmentText(summary)}</p>
        </Link>

        <ApplicationSummaryCards />

        {comingSoonCards.map(({ label, text, Icon }) => (
          <div key={label} className="rounded-2xl border border-dashed border-slate-300 bg-white p-5">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-4 flex items-center gap-2 font-bold text-navy">
              {label}
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">
                Coming soon
              </span>
            </p>
            <p className="mt-1 text-sm text-slate-600">{text}</p>
          </div>
        ))}
      </div>

      <div className="card mt-10 p-6">
        <h2 className="text-lg font-bold text-navy">Account information</h2>
        <dl className="mt-4 divide-y divide-slate-100 text-sm">
          {accountInfo.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt className="text-slate-500">{label}</dt>
              <dd className="min-w-0 break-words text-right font-medium text-navy">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </DashboardLayout>
  );
}