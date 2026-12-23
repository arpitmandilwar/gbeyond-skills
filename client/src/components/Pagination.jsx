import { ChevronLeft, ChevronRight } from "lucide-react";

const buttonClass = "btn-secondary disabled:cursor-not-allowed disabled:opacity-50";

export default function Pagination({ page, totalPages, onChange, disabled = false }) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-3">
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(page - 1)}
        disabled={disabled || page <= 1}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Previous
      </button>
      <span className="text-sm text-slate-600" aria-live="polite">
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(page + 1)}
        disabled={disabled || page >= totalPages}
        aria-label="Next page"
      >
        Next
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}