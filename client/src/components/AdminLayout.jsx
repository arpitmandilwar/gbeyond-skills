import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Award, BookOpen, Briefcase, Building2,ClipboardList, GraduationCap, LayoutDashboard, LogOut, Plus, Users } from "lucide-react";
import useAuth from "../hooks/useAuth.js";

const itemClass =
  "flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors";

const linkClass = ({ isActive }) =>
  `${itemClass} ${isActive ? "bg-brand-soft text-brand" : "text-slate-700 hover:bg-slate-100"}`;

export default function AdminLayout({ title, subtitle, actions, children }) {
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
      setLoggingOut(false);
    }
  };

  return (
    <section className="section">
      <div className="container-page">
        <div className="grid gap-6 lg:grid-cols-[240px_1fr] lg:gap-8">
          <aside className="min-w-0">
            <nav
              aria-label="Admin"
              className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 lg:flex-col lg:overflow-visible"
            >
              <NavLink to="/admin/dashboard" end className={linkClass}>
                <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                Dashboard
              </NavLink>
              <NavLink to="/admin/courses" end className={linkClass}>
                <BookOpen className="h-5 w-5" aria-hidden="true" />
                Courses
              </NavLink>
              <NavLink to="/admin/courses/new" end className={linkClass}>
                <Plus className="h-5 w-5" aria-hidden="true" />
                Add course
              </NavLink>
              <NavLink to="/admin/internships" className={linkClass}>
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
                Internships
              </NavLink>
               <NavLink to="/admin/applications" className={linkClass}>
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
                Applications
              </NavLink>
              <NavLink to="/admin/certificates" end className={linkClass}>
                <Award className="h-5 w-5" aria-hidden="true" />
                Certificates
              </NavLink>
              <NavLink to="/admin/users" className={linkClass}>
                <Users className="h-5 w-5" aria-hidden="true" />
                Users
              </NavLink>
              <NavLink to="/admin/companies" className={linkClass}>
                <Building2 className="h-5 w-5" aria-hidden="true" />
                Companies
              </NavLink>
              <NavLink to="/admin/jobs" className={linkClass}>
                <Briefcase className="h-5 w-5" aria-hidden="true" />
                Jobs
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
                <p className="eyebrow">Admin</p>
                <h1 className="mt-2 break-words text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
                  {title}
                </h1>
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