import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";
import useAuth from "../hooks/useAuth.js";
import { navLinks } from "../data/demoData.js";
import NotificationBell from "./NotificationBell.jsx";

const desktopLinkClass = ({ isActive }) =>
  `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
    isActive ? "bg-brand-soft text-brand" : "text-slate-600 hover:bg-slate-100 hover:text-navy"
  }`;

const mobileLinkClass = ({ isActive }) =>
  `block rounded-lg px-3 py-3 text-base font-medium transition-colors ${
    isActive ? "bg-brand-soft text-brand" : "text-slate-700 hover:bg-slate-100"
  }`;

export default function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, loading, logout } = useAuth();

  const [openAt, setOpenAt] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const home = {
    admin: { path: "/admin/dashboard", label: "Admin" },
    employer: { path: "/employer/dashboard", label: "Dashboard" },
  }[user?.role] ?? { path: "/dashboard", label: "Dashboard" };

  const dashboardPath = home.path;
  const dashboardLabel = home.label;

  const open = openAt === pathname;
  const closeMenu = () => setOpenAt(null);
  const toggleMenu = () => setOpenAt(open ? null : pathname);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpenAt(null);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      await logout();
      closeMenu();
      navigate("/");
    } catch {
      // The user is still signed in and can try again.
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b border-slate-200 bg-white transition-shadow ${
        scrolled ? "shadow-sm" : ""
      }`}
    >
      <nav
        className="container-page flex h-16 items-center justify-between gap-4"
        aria-label="Main"
      >
        <Link
          to="/"
          className="rounded-lg"
          onClick={closeMenu}
          aria-label="GBeyond Skills home"
        >
          <BrandLogo />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {navLinks.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.to === "/"}
                className={desktopLinkClass}
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Right side: one bell for every screen size, then the desktop buttons, then the mobile menu button */}
        <div className="flex items-center gap-2 lg:gap-3">
          {!loading && user && <NotificationBell />}

          <div className="hidden items-center gap-3 lg:flex">
            {!loading &&
              (user ? (
                <>
                  <Link to={dashboardPath} className="btn-secondary">
                    {dashboardLabel}
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="btn-primary"
                  >
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn-secondary">
                    Login
                  </Link>
                  <Link to="/register" className="btn-primary">
                    Sign Up
                  </Link>
                </>
              ))}
          </div>

          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-navy transition-colors hover:bg-slate-100 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={toggleMenu}
          >
            {open ? (
              <X className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Menu className="h-6 w-6" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {open && (
        <>
          <div
            className="fixed inset-x-0 bottom-0 top-16 bg-navy/40 lg:hidden"
            onClick={closeMenu}
            aria-hidden="true"
          />

          <div
            id="mobile-menu"
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-slate-200 bg-white shadow-lg lg:hidden"
          >
            <ul className="container-page space-y-1 py-4">
              {navLinks.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    end={link.to === "/"}
                    className={mobileLinkClass}
                    onClick={closeMenu}
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}

              {!loading && (
                <li className="grid grid-cols-2 gap-3 pt-3">
                  {user ? (
                    <>
                      <Link
                        to={dashboardPath}
                        className="btn-secondary"
                        onClick={closeMenu}
                      >
                        {dashboardLabel}
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="btn-primary"
                      >
                        {loggingOut ? "Logging out..." : "Logout"}
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        className="btn-secondary"
                        onClick={closeMenu}
                      >
                        Login
                      </Link>

                      <Link
                        to="/register"
                        className="btn-primary"
                        onClick={closeMenu}
                      >
                        Sign Up
                      </Link>
                    </>
                  )}
                </li>
              )}
            </ul>
          </div>
        </>
      )}
    </header>
  );
}