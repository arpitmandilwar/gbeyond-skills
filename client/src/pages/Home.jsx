import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Briefcase, Check, GraduationCap, Rocket } from "lucide-react";
import HeroIllustration from "../components/HeroIllustration.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import CourseCard from "../components/CourseCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import {
  audienceTags,
  howItWorks,
  platformCategories,
  whyChooseUs,
} from "../data/demoData.js";
import { iconMap } from "../data/iconMap.js";
import { fetchCourses } from "../services/courseService.js";
import { isCanceled } from "../utils/apiError.js";

const heroPoints = [
  "Practical, hands-on learning",
  "Beginner-friendly paths",
  "Built for college students",
];

function Hero() {
  return (
    <section
      className="relative overflow-hidden bg-gradient-to-b from-white to-surface"
      aria-labelledby="hero-heading"
    >
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="container-page relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:gap-12 lg:py-24">
        <div className="min-w-0">
          <p className="inline-flex rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
            Welcome to GBeyond Skills
          </p>
          <h1
            id="hero-heading"
            className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-navy sm:text-5xl lg:text-6xl"
          >
            Learn. Build. <span className="text-brand">Grow.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Learn new skills, gain practical experience and discover opportunities to start your
            career.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/courses" className="btn-primary btn-lg w-full sm:w-auto">
              Explore Courses
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/jobs" className="btn-secondary btn-lg w-full sm:w-auto">
              Explore Jobs
            </Link>
          </div>

          <ul className="mt-8 space-y-2">
            {heroPoints.map((point) => (
              <li key={point} className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-success-soft text-success">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {point}
              </li>
            ))}
          </ul>

          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Programmes we support">
            {audienceTags.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600"
              >
                {tag}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex justify-center lg:justify-end">
          <HeroIllustration />
        </div>
      </div>
    </section>
  );
}

function PlatformCategories() {
  return (
    <section className="section" aria-labelledby="categories-heading">
      <div className="container-page">
        <SectionHeading
          id="categories-heading"
          eyebrow="One platform"
          title="Everything you need to start your career"
          subtitle="Courses, internships and jobs in one place."
        />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {platformCategories.map((category) => {
            const Icon = iconMap[category.icon];
            return (
              <Link key={category.id} to={category.to} className="card card-hover group block p-6">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-xl font-bold text-navy">{category.title}</h3>
                <p className="mt-2 text-slate-600">{category.description}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                  {category.cta}
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function PopularCourses() {
  // Real, published courses only. While loading or after an error nothing fake is shown.
  const [state, setState] = useState({ status: "loading", courses: [] });

  useEffect(() => {
    const controller = new AbortController();

    fetchCourses({ page: 1, limit: 4 }, controller.signal)
      .then((data) => setState({ status: "ready", courses: data?.courses ?? [] }))
      .catch((error) => {
        if (isCanceled(error)) return;
        setState({ status: "error", courses: [] });
      });

    return () => controller.abort();
  }, []);

  return (
    <section className="section bg-white" aria-labelledby="courses-heading">
      <div className="container-page">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <SectionHeading
            id="courses-heading"
            align="left"
            eyebrow="Popular courses"
            title="Start with in-demand skills"
          />
          <Link to="/courses" className="btn-secondary w-full shrink-0 sm:w-auto">
            View all courses
          </Link>
        </div>

        <div className="mt-8">
          {state.status === "loading" ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="card h-64 animate-pulse p-5">
                  <div className="h-5 w-24 rounded-full bg-slate-100" />
                  <div className="mt-5 h-5 w-3/4 rounded bg-slate-100" />
                  <div className="mt-3 h-3 w-full rounded bg-slate-100" />
                  <div className="mt-2 h-3 w-5/6 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : state.courses.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {state.courses.map((course) => (
                <CourseCard key={course.slug} course={course} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={state.status === "error" ? "Courses are unavailable right now" : "No courses yet"}
              message={
                state.status === "error"
                  ? "We could not load the courses. Please try again in a moment."
                  : "New courses will appear here as soon as they are published. Please check back soon."
              }
            />
          )}
        </div>
      </div>
    </section>
  );
}

const opportunityLinks = [
  {
    id: "internships",
    title: "Internships",
    description: "Open internships from verified companies, with the details you need before you apply.",
    to: "/internships",
    cta: "See open internships",
    Icon: GraduationCap,
  },
  {
    id: "jobs",
    title: "Fresher jobs",
    description: "Entry-level jobs from verified companies, posted and approved on GBeyond Skills.",
    to: "/jobs",
    cta: "See open jobs",
    Icon: Briefcase,
  },
];

function LatestOpportunities() {
  return (
    <section className="section" aria-labelledby="opportunities-heading">
      <div className="container-page">
        <SectionHeading
          id="opportunities-heading"
          eyebrow="Opportunities"
          title="Internships and fresher jobs"
          subtitle="Every listing is posted by a verified employer and approved before it goes live."
        />

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {opportunityLinks.map(({ id, title, description, to, cta, Icon }) => (
            <Link key={id} to={to} className="card card-hover group block p-6">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl font-bold text-navy">{title}</h3>
              <p className="mt-2 text-slate-600">{description}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                {cta}
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function WhyChoose() {
  return (
    <section className="section bg-white" aria-labelledby="why-heading">
      <div className="container-page">
        <SectionHeading
          id="why-heading"
          eyebrow="Why choose GBeyond Skills?"
          title="Built for students who are just getting started"
        />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {whyChooseUs.map((item) => {
            const Icon = iconMap[item.icon];
            return (
              <div
                key={item.id}
                className="card-hover rounded-2xl border border-slate-200 bg-surface p-6"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-success-soft text-success">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-bold text-navy">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="section" aria-labelledby="how-heading">
      <div className="container-page">
        <SectionHeading id="how-heading" eyebrow="How GBeyond Skills works" title="Three simple steps" />
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {howItWorks.map((item, index) => (
            <li key={item.id} className="card card-hover relative p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-navy text-base font-bold text-white">
                {item.step}
              </span>
              <h3 className="mt-4 text-lg font-bold text-navy">{item.title}</h3>
              <p className="mt-2 text-slate-600">{item.description}</p>
              {index < howItWorks.length - 1 && (
                <span
                  className="absolute -right-7 top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-brand md:flex"
                  aria-hidden="true"
                >
                  <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function CallToAction() {
  return (
    <section className="px-4 pb-14 sm:px-6 sm:pb-20 lg:px-8" aria-labelledby="cta-heading">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-navy px-6 py-12 text-center sm:px-12 sm:py-16">
        <div
          className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-16 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-brand/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white">
            <Rocket className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2
            id="cta-heading"
            className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl"
          >
            Your career journey starts here.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-300">
            Create your GBeyond Skills account to get ready for what is coming next.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/register" className="btn-primary btn-lg w-full sm:w-auto">
              Join GBeyond Skills
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/courses" className="btn-outline-light btn-lg w-full sm:w-auto">
              Explore Courses
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <PlatformCategories />
      <PopularCourses />
      <LatestOpportunities />
      <WhyChoose />
      <HowItWorks />
      <CallToAction />
    </>
  );
}