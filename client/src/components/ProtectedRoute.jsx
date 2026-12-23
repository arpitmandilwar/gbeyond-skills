import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";

// Wrap protected pages in <Route element={<ProtectedRoute />}>.
// The optional roles prop limits a group of routes to certain roles, for example roles={["admin"]}.
// This only decides what the page shows. The backend enforces roles on every API call.
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-live="polite">
        <span
          className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand"
          aria-hidden="true"
        />
        <span className="sr-only">Checking your session...</span>
      </div>
    );
  }

  if (!user) {
    // The requested page is remembered so login can send the student back to it.
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.includes(user.role)) {
    // Each role goes back to its own area. Students and everyone else go to the home page.
    const home = { admin: "/admin/dashboard", employer: "/employer/dashboard" }[user.role] ?? "/";
    return <Navigate to={home} replace />;
  }

  return <Outlet />;
}