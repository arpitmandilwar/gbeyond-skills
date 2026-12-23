import Logo from "./Logo.jsx";
import { BRAND } from "../config/brand.js";

export default function BrandLogo({ light = false, textClassName = "text-lg sm:text-xl" }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Logo />
      <span
        className={`${textClassName} font-extrabold tracking-tight ${light ? "text-white" : "text-navy"}`}
      >
        {BRAND.firstWord}{" "}
        <span className={light ? "text-white/80" : "text-brand"}>{BRAND.lastWord}</span>
      </span>
    </span>
  );
}