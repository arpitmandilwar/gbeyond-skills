import { Link } from "react-router-dom";
import { Hourglass } from "lucide-react";

export default function ComingSoon({ title }) {
  return (
    <section className="section">
      <div className="container-page flex flex-col items-center text-center">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Hourglass className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-3xl font-bold text-navy">{title}</h1>
        <p className="mt-3 max-w-md text-slate-600">This page is coming soon.</p>
        <Link to="/" className="btn-primary mt-8">
          Back to home
        </Link>
      </div>
    </section>
  );
}