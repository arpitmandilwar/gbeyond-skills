export default function SectionHeading({ eyebrow, title, subtitle, id, align = "center", children }) {
  const alignment = align === "center" ? "text-center mx-auto" : "text-left";
  return (
    <div className={`max-w-2xl ${alignment}`}>
      {eyebrow && (
        <p className="text-sm font-semibold uppercase tracking-wide text-brand">{eyebrow}</p>
      )}
      <h2 id={id} className="mt-2 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
        {title}
      </h2>
      {subtitle && <p className="mt-3 text-base text-slate-600">{subtitle}</p>}
      {children}
    </div>
  );
}