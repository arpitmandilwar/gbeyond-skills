import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Briefcase, Building2, ClipboardList, GraduationCap, LayoutDashboard, LogOut } from "lucide-react";
import useAuth from "../hooks/useAuth.js";

const itemClass =
  "flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors";

const linkClass = ({ isActive }) =>
  `${itemClass} ${isActive ? "bg-brand-soft text-brand" : "text-slate-700 hover:bg-slate-100"}`;

// Features planned for later days. They are shown, but they are not links, so nothing leads to a page that does not exist.
function ComingSoon({ icon: Icon, children }) {
  return (
    <span
      aria-disabled="true"
      className={`${itemClass} cursor-not-allowed justify-between text-slate-400`}
    >
      <span className="flex items-center gap-2.5">
        <Icon className="h-5 w-5" aria-hidden="true" />
        {children}
      </span>
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">Coming soon</span>
    </span>
  );
}

// The shell of the employer pages. It follows DashboardLayout (the student shell) but has its own menu.
export default function EmployerLayout({ eyebrow = "Employer account", title, subtitle, actions, children }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      navigate("/");
    } catch {
      // The request failed, so the employer is still signed in and can try again.
      setLoggingOut(false);
    }
  };

  return (
    <section className="section">
      <div className="container-page">
        <div className="grid gap-6 lg:grid-cols-[240px_1fr] lg:gap-8">
          <aside className="min-w-0">
            <nav
              aria-label="Employer account"
              className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 lg:flex-col lg:overflow-visible"
            >
              <NavLink to="/employer/dashboard" end className={linkClass}>
                <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                Dashboard
              </NavLink>
              <NavLink to="/employer/company-profile" className={linkClass}>
                <Building2 className="h-5 w-5" aria-hidden="true" />
                Company Profile
              </NavLink>
              <NavLink to="/employer/jobs" className={linkClass}>
                <Briefcase className="h-5 w-5" aria-hidden="true" />
                My Jobs
              </NavLink>
              <NavLink to="/employer/internships" className={linkClass}>
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
                My Internships
              </NavLink>
              <NavLink to="/employer/applications" className={linkClass}>
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
                Applications
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className={`${itemClass} text-slate-700 hover:bg-slate-100 disabled:opacity-60 lg:mt-2 lg:border-t lg:border-slate-100`}
              >
                <LogOut className="h-5 w-5" aria-hidden="true" />
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </nav>
          </aside>

          <div className="min-w-0">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="eyebrow">{eyebrow}</p>
                <h1 className="mt-2 break-words text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">{title}</h1>
                {subtitle && <p className="mt-3 max-w-2xl text-slate-600">{subtitle}</p>}
              </div>
              {actions}
            </div>
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
    </section>
  );
}