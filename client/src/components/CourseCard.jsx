import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, Clock } from "lucide-react";

export default function CourseCard({ course }) {
  const { title, category, level, duration, slug, shortDescription } = course;

  return (
    <article className="card card-hover flex h-full flex-col p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
          {category}
        </span>
      </div>

      <h3 className="mt-4 text-lg font-bold leading-snug text-navy">{title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{shortDescription}</p>

      <dl className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Level</dt>
          <BarChart3 className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <dd>{level}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Duration</dt>
          <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <dd>{duration}</dd>
        </div>
      </dl>

      <Link
        to={`/courses/${slug}`}
        className="btn-primary mt-5 w-full"
        aria-label={`View details for ${title}`}
      >
        View Details
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </article>
  );
}