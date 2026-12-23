import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BarChart3, Check, ChevronDown, Clock, Layers } from "lucide-react";
import CourseCard from "../components/CourseCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import EnrollmentPanel from "../components/EnrollmentPanel.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { fetchCourse, fetchCourses } from "../services/courseService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";

function MoreCourses({ currentSlug }) {
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    fetchCourses({ limit: 4 }, controller.signal)
      .then((data) => setCourses(data.courses.filter((item) => item.slug !== currentSlug).slice(0, 3)))
      .catch(() => {
        // This section is optional. If it fails, it is simply left out.
      });
    return () => controller.abort();
  }, [currentSlug]);

  if (courses.length === 0) return null;

  return (
    <section className="section border-t border-slate-200 bg-white pt-12 sm:pt-14" aria-labelledby="more-courses-heading">
      <div className="container-page">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <h2 id="more-courses-heading" className="text-2xl font-bold text-navy">
            More courses
          </h2>
          <Link to="/courses" className="btn-secondary w-full sm:w-auto">
            View all courses
          </Link>
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((item) => (
            <CourseCard key={item.slug} course={item} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CourseDetailsContent({ course }) {
  const {
    slug,
    title,
    shortDescription,
    description,
    category,
    level,
    duration,
    language,
    instructor,
    skills,
    prerequisites,
    learningOutcomes,
    syllabus,
  } = course;

  const lessonCount = syllabus.reduce((sum, section) => sum + section.lessons.length, 0);

  const summaryRows = [
    ["Category", category],
    ["Level", level],
    ["Duration", duration],
    ["Language", language],
    ["Instructor", instructor],
    ["Modules", syllabus.length],
    ["Lessons", lessonCount],
  ];

  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-8 sm:py-12">
          <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link to="/courses" className="rounded font-medium text-brand hover:text-brand-dark">
                  Courses
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="min-w-0 break-words text-slate-700">
                {title}
              </li>
            </ol>
          </nav>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
              {category}
            </span>
          </div>

          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-navy sm:text-4xl">
            {title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {shortDescription}
          </p>

          <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-700">
            <div className="flex items-center gap-2">
              <dt className="sr-only">Level</dt>
              <BarChart3 className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <dd>{level}</dd>
            </div>
            <div className="flex items-center gap-2">
              <dt className="sr-only">Duration</dt>
              <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <dd>{duration}</dd>
            </div>
            <div className="flex items-center gap-2">
              <dt className="sr-only">Modules</dt>
              <Layers className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <dd>{syllabus.length} modules</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="section">
        <div className="container-page grid gap-8 lg:grid-cols-3 lg:gap-10">
          <aside className="order-first lg:order-none lg:col-start-3 lg:row-start-1">
            <div className="card p-6 lg:sticky lg:top-24">
              <h2 className="text-lg font-bold text-navy">Course summary</h2>
              <dl className="mt-4 divide-y divide-slate-100 text-sm">
                {summaryRows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-2.5">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="min-w-0 break-words text-right font-medium text-navy">{value}</dd>
                  </div>
                ))}
              </dl>

              <p className="mt-4 text-2xl font-extrabold text-navy">Free to enroll</p>
              <p className="mt-1 text-xs text-slate-500">
                Payments are not available yet, so every published course is free for now.
              </p>

              <EnrollmentPanel course={course} />

            </div>
          </aside>

          <div className="min-w-0 space-y-10 lg:col-span-2 lg:col-start-1 lg:row-start-1">

            <div>
              <h2 className="text-2xl font-bold text-navy">About This Course</h2>
              <p className="mt-4 whitespace-pre-line leading-relaxed text-slate-700">{description}</p>
              {skills.length > 0 && (
                <>
                  <h3 className="mt-6 text-sm font-semibold text-navy">Skills you will gain</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <li
                        key={skill}
                        className="rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand"
                      >
                        {skill}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            {learningOutcomes.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-navy">What You Will Learn</h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {learningOutcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-3 text-slate-700">
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      {outcome}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {syllabus.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-navy">Course Syllabus</h2>
                <div className="mt-5 space-y-3">
                  {syllabus.map((section, index) => (
                    <details
                      key={`${section.title}-${index}`}
                      open={index === 0}
                      className="group card overflow-hidden"
                    >
                      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-4 hover:bg-slate-50 sm:px-5 [&::-webkit-details-marker]:hidden">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-navy">{section.title}</span>
                          <span className="block text-xs text-slate-500">
                            {section.lessons.length} {section.lessons.length === 1 ? "lesson" : "lessons"}
                          </span>
                        </span>
                        <ChevronDown
                          className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                          aria-hidden="true"
                        />
                      </summary>
                      <ul className="space-y-3 border-t border-slate-100 px-4 py-4 text-sm text-slate-700 sm:px-5">
                        {section.lessons.map((lesson, lessonIndex) => (
                          <li key={`${lesson.title}-${lessonIndex}`} className="flex items-start gap-2.5">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                            <span className="min-w-0 flex-1">
                              <span className="block">{lesson.title}</span>
                              {lesson.description && (
                                <span className="block text-xs text-slate-500">{lesson.description}</span>
                              )}
                            </span>
                            {lesson.duration && (
                              <span className="shrink-0 text-xs text-slate-500">{lesson.duration}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </details>
                  ))}
                </div>
              </div>
            )}

            {prerequisites.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-navy">Prerequisites</h2>
                <ul className="mt-5 space-y-3">
                  {prerequisites.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-slate-700">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-navy" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      <MoreCourses currentSlug={slug} />
    </>
  );
}

export default function CourseDetails() {
  const { courseId: slug } = useParams(); // the route is courses/:courseId and the value is the slug
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, course } or { key, notFound, error }

  const requestKey = JSON.stringify([slug, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    fetchCourse(slug, controller.signal)
      .then((data) => setResult({ key: requestKey, course: data.course }))
      .catch((error) => {
        if (isCanceled(error)) return;
        setResult({
          key: requestKey,
          notFound: error.response?.status === 404,
          error: describeApiError(error),
        });
      });

    return () => controller.abort();
  }, [requestKey, slug]);

  const current = result !== null && result.key === requestKey ? result : null;

  if (!current) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-live="polite">
        <span
          className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand"
          aria-hidden="true"
        />
        <span className="sr-only">Loading course...</span>
      </div>
    );
  }

  if (current.notFound) {
    return (
      <section className="section">
        <div className="container-page max-w-2xl">
          <EmptyState
            title="Course not found"
            message="We could not find a course with that link. It may have been moved, or the address may be incorrect."
          >
            <Link to="/courses" className="btn-primary">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Courses
            </Link>
          </EmptyState>
        </div>
      </section>
    );
  }

  if (current.error) {
    return (
      <section className="section">
        <div className="container-page max-w-2xl space-y-4">
          <StatusMessage variant="error" title="We could not load this course">
            {current.error}
          </StatusMessage>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
              Try again
            </button>
            <Link to="/courses" className="btn-secondary">
              Back to Courses
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // key resets the enrolment state when moving between courses
  return <CourseDetailsContent key={current.course.slug} course={current.course} />;
}