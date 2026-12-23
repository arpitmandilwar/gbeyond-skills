import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, ExternalLink } from "lucide-react";
import EmptyState from "../components/EmptyState.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { completeLesson, getLearningCourse, getProgress } from "../services/learningService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { getVideo } from "../utils/video.js";

function ProgressBar({ percent, label }) {
  return (
    <div
      className="h-2.5 overflow-hidden rounded-full bg-slate-100"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div className="h-full rounded-full bg-success transition-all" style={{ width: `${percent}%` }} />
    </div>
  );
}

function LessonVideo({ url }) {
  const video = getVideo(url);

  if (!video) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center text-sm text-slate-600">
        No video has been added for this lesson yet. Use the lesson notes above.
      </div>
    );
  }

  if (video.type === "embed") {
    return (
      <div className="aspect-video overflow-hidden rounded-xl bg-slate-900">
        <iframe
          src={video.src}
          title="Lesson video"
          loading="lazy"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          allow="encrypted-media; picture-in-picture; fullscreen"
          className="h-full w-full border-0"
        />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-6">
      <p className="text-sm text-slate-600">This lesson's video is on another website.</p>
      <a href={video.href} target="_blank" rel="noopener noreferrer" className="btn-secondary mt-4">
        Open the video
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
    </div>
  );
}

function LearningView({ data }) {
  const { user, refreshUser } = useAuth();
  const { course, enrollmentId, preview } = data;
  const [progress, setProgress] = useState(data.progress); // null for an admin preview
  const [searchParams, setSearchParams] = useSearchParams();
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type, text }
  const submittingRef = useRef(false); // blocks a second click before React re-renders
  const titleRef = useRef(null);

  const lessons = useMemo(
    () =>
      course.syllabus.flatMap((section, sectionIndex) =>
        section.lessons.map((lesson) => ({ ...lesson, sectionTitle: section.title, sectionIndex }))
      ),
    [course]
  );

  const completedIds = useMemo(() => new Set(progress?.completedLessonIds ?? []), [progress]);

  // The first lesson shown is the one in the address (so a refresh keeps the place), otherwise
  // the first lesson that is not completed yet, otherwise the first lesson.
  const [selectedId, setSelectedId] = useState(() => {
    const requested = searchParams.get("lesson");
    if (lessons.some((lesson) => lesson.id === requested)) return requested;
    return (lessons.find((lesson) => !completedIds.has(lesson.id)) ?? lessons[0])?.id ?? null;
  });

  const selectedIndex = lessons.findIndex((lesson) => lesson.id === selectedId);
  const selected = selectedIndex >= 0 ? lessons[selectedIndex] : null;
  const previous = selectedIndex > 0 ? lessons[selectedIndex - 1] : null;
  const next = selectedIndex >= 0 && selectedIndex < lessons.length - 1 ? lessons[selectedIndex + 1] : null;

  const select = (id) => {
    setSelectedId(id);
    setSearchParams({ lesson: id }, { replace: true });
    setFeedback(null);
    // Move keyboard and screen reader focus to the new lesson title.
    requestAnimationFrame(() => titleRef.current?.focus());
  };

  const handleComplete = async () => {
    if (submittingRef.current || !enrollmentId || !selected) return;
    submittingRef.current = true;
    setSubmitting(true);
    setFeedback(null);

    try {
      const done = await completeLesson(enrollmentId, selected.id);
      let latest = done.progress;
      try {
        // Read the progress back from the backend so the page shows exactly what is saved.
        latest = (await getProgress(enrollmentId)).progress;
      } catch {
        // The answer to the request above was already calculated by the server.
      }
      setProgress(latest);
      setFeedback({
        type: "success",
        text: latest.isCompleted ? "Lesson completed. You have finished this course!" : done.message,
      });
    } catch (error) {
      if (error.response?.status === 401) {
        await refreshUser(); // the session expired
        return;
      }
      setFeedback({ type: "error", text: describeApiError(error) });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const backLink =
    user.role === "admin" ? (
      <Link to="/admin/courses" className="font-medium text-brand hover:text-brand-dark">
        Admin courses
      </Link>
    ) : (
      <Link to="/my-learning" className="font-medium text-brand hover:text-brand-dark">
        My Learning
      </Link>
    );

  return (
    <section className="section">
      <div className="container-page">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
          <ol className="flex flex-wrap items-center gap-2">
            <li>{backLink}</li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="min-w-0 break-words text-slate-700">
              {course.title}
            </li>
          </ol>
        </nav>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
            {course.category}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
            {course.level}
          </span>
        </div>
        <h1 className="mt-3 max-w-3xl break-words text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
          {course.title}
        </h1>
        <p className="mt-3 max-w-3xl whitespace-pre-line text-slate-600">{course.description}</p>

        {preview && (
          <div className="mt-6">
            <StatusMessage variant="info">
              Admin preview. Progress is not tracked for admin accounts.
              {!course.isPublished && " This course is not published, so students cannot see it."}
            </StatusMessage>
          </div>
        )}

        {progress && (
          <div className="card mt-6 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold text-navy">
                {progress.isCompleted ? "Course completed" : "Your progress"}
              </p>
              <p className="text-sm text-slate-600">
                {progress.completedLessons} of {progress.totalLessons}{" "}
                {progress.totalLessons === 1 ? "lesson" : "lessons"} completed ·{" "}
                <span className="font-semibold text-navy">{progress.progressPercentage}%</span>
              </p>
            </div>
            <div className="mt-3">
              <ProgressBar percent={progress.progressPercentage} label={`Progress in ${course.title}`} />
            </div>
            {progress.isCompleted && (
              <p className="mt-3 text-sm font-medium text-success">
                You have completed every lesson in this course.
              </p>
            )}
          </div>
        )}

        {lessons.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title="This course has no lessons yet"
              message="The lessons for this course have not been added. Please check back later."
            >
              <Link to={user.role === "admin" ? "/admin/courses" : "/my-learning"} className="btn-primary">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Go back
              </Link>
            </EmptyState>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
            <div className="min-w-0">
              {selected && (
                <article className="card p-5 sm:p-7">
                  <p className="text-sm text-slate-500">
                    Section {selected.sectionIndex + 1}: {selected.sectionTitle}
                  </p>
                  <h2
                    ref={titleRef}
                    tabIndex={-1}
                    className="mt-1 break-words text-2xl font-bold text-navy outline-none"
                  >
                    {selected.title}
                  </h2>
                  {selected.duration && <p className="mt-1 text-sm text-slate-500">Duration: {selected.duration}</p>}

                  {selected.description && (
                    <p className="mt-4 whitespace-pre-line leading-relaxed text-slate-700">{selected.description}</p>
                  )}

                  <div className="mt-6">
                    <LessonVideo url={selected.videoUrl} />
                  </div>

                  {feedback && (
                    <div className="mt-6" aria-live="polite">
                      <StatusMessage variant={feedback.type}>{feedback.text}</StatusMessage>
                    </div>
                  )}

                  <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={() => previous && select(previous.id)}
                      disabled={!previous}
                      className="btn-secondary disabled:opacity-50"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Previous Lesson
                    </button>

                    {progress &&
                      (completedIds.has(selected.id) ? (
                        <span className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-success-soft px-4 text-sm font-semibold text-success">
                          <Check className="h-4 w-4" aria-hidden="true" />
                          Completed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleComplete}
                          disabled={submitting}
                          aria-busy={submitting}
                          className="btn-primary disabled:opacity-60"
                        >
                          {submitting ? "Saving..." : "Mark as completed"}
                        </button>
                      ))}

                    <button
                      type="button"
                      onClick={() => next && select(next.id)}
                      disabled={!next}
                      className="btn-secondary disabled:opacity-50"
                    >
                      Next Lesson
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              )}
            </div>

            <aside aria-label="Course lessons" className="min-w-0">
              <div className="card p-4 sm:p-5">
                <h2 className="text-lg font-bold text-navy">Course content</h2>
                <div className="mt-4 space-y-5">
                  {course.syllabus.map((section, sectionIndex) => (
                    <div key={`${section.title}-${sectionIndex}`}>
                      <h3 className="text-sm font-semibold text-slate-500">
                        {sectionIndex + 1}. {section.title}
                      </h3>
                      <ul className="mt-2 space-y-1">
                        {section.lessons.map((lesson) => {
                          const isSelected = lesson.id === selectedId;
                          const isDone = completedIds.has(lesson.id);
                          return (
                            <li key={lesson.id}>
                              <button
                                type="button"
                                onClick={() => select(lesson.id)}
                                aria-current={isSelected ? "true" : undefined}
                                className={`flex min-h-11 w-full items-start gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                                  isSelected ? "bg-brand-soft text-brand" : "text-slate-700 hover:bg-slate-100"
                                }`}
                              >
                                <span
                                  className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                    isDone ? "border-success bg-success text-white" : "border-slate-300 bg-white"
                                  }`}
                                  aria-hidden="true"
                                >
                                  {isDone && <Check className="h-3 w-3" />}
                                </span>
                                <span className="min-w-0 flex-1 break-words">
                                  {lesson.title}
                                  {isDone && <span className="sr-only"> (completed)</span>}
                                </span>
                                {lesson.duration && (
                                  <span className="shrink-0 text-xs text-slate-500">{lesson.duration}</span>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}

export default function LearnCourse() {
  const { courseId } = useParams();
  const { refreshUser } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } or { key, failure }

  const requestKey = JSON.stringify([courseId, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    getLearningCourse(courseId, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch(async (error) => {
        if (isCanceled(error)) return;
        if (error.response?.status === 401) {
          await refreshUser(); // expired session: the route guard sends the visitor to login
          return;
        }
        setResult({
          key: requestKey,
          failure: {
            status: error.response?.status,
            message: describeApiError(error),
            courseSlug: error.response?.data?.courseSlug,
          },
        });
      });

    return () => controller.abort();
  }, [requestKey, courseId, refreshUser]);

  const current = result !== null && result.key === requestKey ? result : null;

  if (!current) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-live="polite">
        <span
          className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand"
          aria-hidden="true"
        />
        <span className="sr-only">Loading lessons...</span>
      </div>
    );
  }

  if (current.failure) {
    const { status, message, courseSlug } = current.failure;

    if (status === 403) {
      return (
        <section className="section">
          <div className="container-page max-w-2xl">
            <EmptyState title="You are not enrolled in this course" message={message}>
              {courseSlug && (
                <Link to={`/courses/${courseSlug}`} className="btn-primary">
                  View the course
                </Link>
              )}
              <Link to="/my-learning" className="btn-secondary">
                My Learning
              </Link>
            </EmptyState>
          </div>
        </section>
      );
    }

    if (status === 400 || status === 404) {
      return (
        <section className="section">
          <div className="container-page max-w-2xl">
            <EmptyState title="Course not found" message="This course does not exist, or it is not available right now.">
              <Link to="/my-learning" className="btn-primary">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to My Learning
              </Link>
            </EmptyState>
          </div>
        </section>
      );
    }

    return (
      <section className="section">
        <div className="container-page max-w-2xl space-y-4">
          <StatusMessage variant="error" title="We could not load this course">
            {message}
          </StatusMessage>
          <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
            Try again
          </button>
        </div>
      </section>
    );
  }

  // key resets the selected lesson when moving between courses
  return <LearningView key={current.data.course.id} data={current.data} />;
}