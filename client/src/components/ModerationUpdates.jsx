import { Link } from "react-router-dom";
import { formatDate } from "../utils/profile.js";

const OUTCOME = {
  approved: "was approved and published.",
  rejected: "was rejected.",
  closed: "was closed by the GBeyond Skills team.",
};

// Messages on the employer dashboard about what an admin decided for their jobs and internships.
export default function ModerationUpdates({ updates }) {
  if (!Array.isArray(updates) || updates.length === 0) return null;
  return (
    <section aria-labelledby="moderation-updates" className="mt-10">
      <h2 id="moderation-updates" className="text-lg font-bold text-navy">
        Updates from GBeyond Skills
      </h2>
      <ul className="mt-4 space-y-3">
        {updates.map((update) => (
          <li key={update.id} className="card p-4">
            <p className="break-words text-sm text-slate-800">
              Your {update.kind} <strong className="text-navy">{update.title}</strong> {OUTCOME[update.status] ?? `is now ${update.status}.`}
            </p>
            {update.reason && (
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-600">
                {update.status === "rejected" ? "Reason: " : "Note: "}
                {update.reason}
              </p>
            )}
            <p className="mt-2 text-xs text-slate-500">
              {formatDate(update.createdAt)} ·{" "}
              <Link to={update.kind === "internship" ? "/employer/internships" : "/employer/jobs"} className="font-semibold text-brand hover:underline">
                View my {update.kind === "internship" ? "internships" : "jobs"}
              </Link>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}