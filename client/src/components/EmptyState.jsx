import { SearchX } from "lucide-react";

export default function EmptyState({ title, message, children }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <SearchX className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-xl font-bold text-navy">{title}</h2>
      <p className="mt-2 max-w-md text-slate-600">{message}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}