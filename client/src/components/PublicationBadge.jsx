// Whether a listing is visible to the public right now. Only approved and published listings are.
export default function PublicationBadge({ published }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${published ? "bg-success-soft text-success" : "bg-slate-100 text-slate-600"}`}
    >
      <span className="sr-only">Publication: </span>
      {published ? "Published" : "Not published"}
    </span>
  );
}