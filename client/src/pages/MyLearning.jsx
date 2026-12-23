import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Award, BookOpen } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Pagination from "../components/Pagination.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { generateCertificate, listMyCertificates } from "../services/certificateService.js";
import { listMyEnrollments } from "../services/enrollmentService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { formatDate } from "../utils/profile.js";

const PAGE_SIZE = 6;

function CertificateArea({ certificate, generating, error, onGenerate }) {
  if (certificate?.status === "revoked") {
    return (
      <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
        Your certificate for this course has been revoked.
      </p>
    );
  }

  if (certificate) {
    return (
      <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-success-soft px-3 py-2 text-sm">
        <span className="inline-flex items-center gap-2 font-semibold text-success">
          <Award className="h-4 w-4" aria-hidden="true" />
          Certificate earned
        </span>
        <Link to="/my-certificates" className="font-semibold text-brand underline underline-offset-2">
          View
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={onGenerate}
        disabled={generating}
        className="btn-primary w-full disabled:opacity-60"
      >
        <Award className="h-4 w-4" aria-hidden="true" />
        {generating ? "Generating..." : "Generate Certificate"}
      </button>
      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}

function EnrollmentCard({ enrollment, certificate, generating, generateError, onGenerate }) {
  const { course, progressPercentage, completedLessons, totalLessons, enrolledAt, status } = enrollment;
  const isEligible = status === "completed" && progressPercentage === 100 && totalLessons > 0;

  if (!course) {
    return (
      <li className="card p-5">
        <p className="font-semibold text-navy">This course is no longer available.</p>
        <p className="mt-1 text-sm text-slate-600">Enrolled on {formatDate(enrolledAt)}</p>
      </li>
    );
  }

  return (
    <li className="card flex flex-col overflow-hidden">
      {course.thumbnail ? (
        <img src={course.thumbnail} alt="" loading="lazy" className="h-40 w-full object-cover" />
      ) : (
        <div className="flex h-40 w-full items-center justify-center bg-brand-soft text-brand" aria-hidden="true">
          <BookOpen className="h-10 w-10" />
        </div>
      )}

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
            {course.category}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
            {course.level}
          </span>
        </div>

        <h2 className="mt-3 break-words text-lg font-bold text-navy">{course.title}</h2>
        <p className="mt-1 text-sm text-slate-600">Enrolled on {formatDate(enrolledAt)}</p>

        <div className="mt-4">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-slate-600">
              {status === "completed" ? "Completed" : "Progress"}
            </span>
            <span className="font-semibold text-navy">{progressPercentage}%</span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label={`Progress in ${course.title}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercentage}
          >
            <div className="h-full rounded-full bg-success" style={{ width: `${progressPercentage}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {totalLessons === 0
              ? "No lessons have been added yet."
              : `${completedLessons} of ${totalLessons} ${totalLessons === 1 ? "lesson" : "lessons"} completed`}
          </p>
        </div>

        {/* Shown only when the course is 100% complete (the server checks this again). */}
        {(isEligible || certificate) && (
          <CertificateArea
            certificate={certificate}
            generating={generating}
            error={generateError}
            onGenerate={() => onGenerate(course.id)}
          />
        )}

        <div className="mt-5 flex-1" />
        {course.isPublished ? (
          <div className="flex flex-col gap-2">
            <Link to={`/learn/${course.id}`} className="btn-primary w-full">
              {status === "completed"
                ? "Review Course"
                : completedLessons > 0
                  ? "Continue Learning"
                  : "Start Learning"}
            </Link>
            <Link to={`/courses/${course.slug}`} className="btn-secondary w-full">
              View Course
            </Link>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-center text-sm text-slate-600">
            This course is currently unavailable.
          </p>
        )}
      </div>
    </li>
  );
}

export default function MyLearning() {
  const { refreshUser } = useAuth();
  const [page, setPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } or { key, error }

  // Certificates, by course ID. If they cannot be loaded, the page still works:
  // the server refuses a duplicate and returns the existing certificate instead.
  const [certificates, setCertificates] = useState({});
  const [generatingId, setGeneratingId] = useState(null);
  const [generateErrors, setGenerateErrors] = useState({});
  const [notice, setNotice] = useState("");
  const generatingRef = useRef(false);

  const requestKey = JSON.stringify([page, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    listMyEnrollments({ page, limit: PAGE_SIZE }, controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch(async (error) => {
        if (isCanceled(error)) return;
        if (error.response?.status === 401) {
          await refreshUser(); // expired session: the route guard sends the student to login
          return;
        }
        setResult({ key: requestKey, error: describeApiError(error) });
      });

    return () => controller.abort();
  }, [requestKey, page, refreshUser]);

  useEffect(() => {
    const controller = new AbortController();
    listMyCertificates(controller.signal)
      .then((response) =>
        setCertificates(Object.fromEntries(response.certificates.map((item) => [item.courseId, item])))
      )
      .catch(() => {}); // not critical for this page
    return () => controller.abort();
  }, []);

  const handleGenerate = async (courseId) => {
    if (generatingRef.current) return; // ignore a second click while the first is running
    generatingRef.current = true;
    setGeneratingId(courseId);
    setNotice("");
    setGenerateErrors((current) => ({ ...current, [courseId]: "" }));
    try {
      const response = await generateCertificate(courseId);
      setCertificates((current) => ({ ...current, [courseId]: response.certificate }));
      setNotice(response.message);
    } catch (failure) {
      if (failure.response?.status === 401) {
        await refreshUser();
        return;
      }
      setGenerateErrors((current) => ({ ...current, [courseId]: describeApiError(failure) }));
    } finally {
      generatingRef.current = false;
      setGeneratingId(null);
    }
  };

  const isCurrent = result !== null && result.key === requestKey;
  const loading = !isCurrent;
  const error = isCurrent ? result.error : undefined;
  const data = result?.data;
  const enrollments = data?.enrollments ?? [];

  let body;
  if (error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load your courses">
          {error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else if (!data) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span
          className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand"
          aria-hidden="true"
        />
        Loading your courses...
      </div>
    );
  } else if (enrollments.length === 0 && data.pagination.total === 0) {
    body = (
      <EmptyState
        title="You have not enrolled in any course yet"
        message="Browse the course catalogue and enroll in a course to see it here."
      >
        <Link to="/courses" className="btn-primary">
          Explore Courses
        </Link>
      </EmptyState>
    );
  } else if (enrollments.length === 0) {
    body = (
      <EmptyState title="No courses on this page" message="Go back to the first page to see your courses.">
        <button type="button" onClick={() => setPage(1)} className="btn-primary">
          Back to the first page
        </button>
      </EmptyState>
    );
  } else {
    body = (
      <>
        {notice && (
          <div className="mb-4">
            <StatusMessage variant="success">
              {notice}{" "}
              <Link to="/my-certificates" className="font-semibold underline underline-offset-2">
                Go to My Certificates
              </Link>
            </StatusMessage>
          </div>
        )}
        <p aria-live="polite" className="text-sm text-slate-600">
          {data.pagination.total} {data.pagination.total === 1 ? "course" : "courses"}
        </p>
        <ul
          aria-busy={loading}
          className={`mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-60" : ""}`}
        >
          {enrollments.map((enrollment) => (
            <EnrollmentCard
              key={enrollment.id}
              enrollment={enrollment}
              certificate={certificates[enrollment.courseId]}
              generating={generatingId === enrollment.courseId}
              generateError={generateErrors[enrollment.courseId]}
              onGenerate={handleGenerate}
            />
          ))}
        </ul>
        <Pagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          onChange={setPage}
          disabled={loading}
        />
      </>
    );
  }

  return (
    <DashboardLayout
      eyebrow="Student account"
      title="My Learning"
      subtitle="The courses you have enrolled in."
      actions={
        <Link to="/courses" className="btn-secondary w-full shrink-0 sm:w-auto">
          Explore Courses
        </Link>
      }
    >
      {body}
    </DashboardLayout>
  );
}