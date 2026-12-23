import { NavLink } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";

const linkClass = ({ isActive }) =>
  `inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
    isActive
      ? "border-brand bg-brand text-white"
      : "border-slate-300 bg-white text-slate-700 hover:border-brand hover:text-brand"
  }`;

// Quick links between the main areas, shown at the top of the Jobs and Internships pages.
// Students also get Dashboard, My Learning and My Applications. The role only decides which links to show.
export default function DiscoverNav() {
  const { user } = useAuth();
  const role = user?.role;

  return (
    <nav aria-label="Explore GBeyond Skills" className="-mx-1 mb-8 flex gap-2 overflow-x-auto px-1 pb-1">
      <NavLink to="/courses" className={linkClass}>
        Courses
      </NavLink>
      <NavLink to="/jobs" className={linkClass}>
        Jobs
      </NavLink>
      <NavLink to="/internships" className={linkClass}>
        Internships
      </NavLink>
      {role === "student" && (
        <>
          <NavLink to="/dashboard" className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/my-learning" className={linkClass}>
            My Learning
          </NavLink>
          <NavLink to="/my-applications" className={linkClass}>
            My Applications
          </NavLink>
        </>
      )}
      {role === "admin" && (
        <NavLink to="/admin/dashboard" className={linkClass}>
          Admin dashboard
        </NavLink>
      )}
    </nav>
  );
}