import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="section">
      <div className="container-page flex flex-col items-center text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand">404</p>
        <h1 className="mt-2 text-3xl font-bold text-navy">Page not found</h1>
        <p className="mt-3 max-w-md text-slate-600">
          The page you are looking for does not exist or has moved.
        </p>
        <Link to="/" className="btn-primary mt-8">
          Back to home
        </Link>
      </div>
    </section>
  );
}