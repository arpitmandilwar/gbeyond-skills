import { Link } from "react-router-dom";
import { BookOpen, Briefcase, GraduationCap } from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";
import { BRAND } from "../config/brand.js";

const benefits = [
  { Icon: BookOpen, text: "Learn practical, career-oriented skills" },
  { Icon: GraduationCap, text: "Discover internships to gain experience" },
  { Icon: Briefcase, text: "Explore fresher and graduate jobs" },
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <section className="py-10 sm:py-14">
      <div className="container-page">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg lg:grid-cols-5">
          <aside className="relative hidden overflow-hidden bg-navy p-10 text-white lg:col-span-2 lg:flex lg:flex-col">
            <div
              className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full border border-white/10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -left-16 top-1/2 h-48 w-48 rounded-full bg-brand/20 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative flex flex-1 flex-col">
              <Link
                to="/"
                className="inline-flex self-start rounded-lg"
                aria-label={`${BRAND.name} home`}
              >
                <BrandLogo light textClassName="text-xl" />
              </Link>
              <p className="mt-8 text-3xl font-extrabold leading-tight">{BRAND.tagline}</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">{BRAND.vision}</p>
              <ul className="mt-8 space-y-4">
                {benefits.map(({ Icon, text }) => (
                  <li key={text} className="flex items-start gap-3 text-sm text-slate-200">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="pt-1">{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          <div className="p-6 sm:p-10 lg:col-span-3">
            <div className="lg:hidden">
              <Link to="/" className="inline-flex rounded-lg" aria-label={`${BRAND.name} home`}>
                <BrandLogo textClassName="text-lg" />
              </Link>
              <p className="mt-1 text-sm font-semibold text-brand">{BRAND.tagline}</p>
            </div>

            <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl lg:mt-0">
              {title}
            </h1>
            <p className="mt-2 text-slate-600">{subtitle}</p>

            {children}

            <div className="mt-8 border-t border-slate-100 pt-6 text-center text-sm text-slate-600">
              {footer}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}