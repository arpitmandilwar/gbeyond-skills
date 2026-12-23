import { Link } from "react-router-dom";

// The profile completion card: percentage, progress bar, what is missing and a link to fix it.
// `completion` is the { percent, missingRequired, missingOptional } object the server sends. Nothing is calculated here.
export default function CompanyCompletion({ completion, showLink = true }) {
  const { percent, missingRequired = [], missingOptional = [] } = completion;
  return (
    <div className="card p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-bold text-navy">Profile completion</h2>
        <span className="text-2xl font-extrabold text-navy">{percent}%</span>
      </div>
      <div
        className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label="Company profile completion"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className="h-full rounded-full bg-success transition-all" style={{ width: `${percent}%` }} />
      </div>

      {missingRequired.length === 0 && missingOptional.length === 0 ? (
        <p className="mt-4 text-sm font-medium text-success">Your company profile is complete.</p>
      ) : (
        <div className="mt-4 space-y-2 text-sm text-slate-600">
          {missingRequired.length > 0 && (
            <p>
              Required, still missing: <span className="font-medium text-navy">{missingRequired.join(", ")}</span>.
            </p>
          )}
          {missingOptional.length > 0 && (
            <p>
              Optional, still missing: <span className="font-medium text-navy">{missingOptional.join(", ")}</span>.
            </p>
          )}
          {showLink && (
            <Link to="/employer/company-profile" className="inline-block font-semibold text-brand hover:underline">
              Complete your profile
            </Link>
          )}
        </div>
      )}
    </div>
  );
}