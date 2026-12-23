import { useState } from "react";

// The company logo, or the first letter of the company name when there is no logo or it fails to load.
export default function CompanyLogo({ logo, name, size = "h-12 w-12" }) {
  const [failed, setFailed] = useState(false);
  if (logo && !failed) {
    return (
      <img
        src={logo}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${size} shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1`}
      />
    );
  }
  return (
    <span
      className={`${size} flex shrink-0 items-center justify-center rounded-xl bg-brand-soft text-lg font-bold text-brand`}
      aria-hidden="true"
    >
      {(name || "?").slice(0, 1).toUpperCase()}
    </span>
  );
}