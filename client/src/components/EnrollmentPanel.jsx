import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BookOpen } from "lucide-react";
import StatusMessage from "./StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { enrollInCourse, listMyEnrollments } from "../services/enrollmentService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";

function StudentEnrollment({ course }) {
  const { user, refreshUser } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [lookup, setLookup] = useState(null); // { key, enrolled } or { key, error }
  const [enrolledNow, setEnrolledNow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null); // { type, text }
  const submittingRef = useRef(false); // blocks a second click before React re-renders

  const lookupKey = JSON.stringify([course.id, user.id, retryCount]);

  // Is this student already enrolled? The backend answers from the logged-in user's own records.
  useEffect(() => {
    const controller = new AbortController();

    listMyEnrollments({ course: course.id, limit: 1 }, controller.signal)
      .then((data) => setLookup({ key: lookupKey, enrolled: data.enrollments.length > 0 }))
      .catch(async (error) => {
        if (isCanceled(error)) return;
        if (error.response?.status === 401) {
          await refreshUser(); // the session expired
          return;
        }
        setLookup({ key: lookupKey, error: describeApiError(error) });
      });

    return () => controller.abort();
  }, [lookupKey, course.id, refreshUser]);

  const current = lookup !== null && lookup.key === lookupKey ? lookup : null;
  const enrolled = enrolledNow || current?.enrolled === true;

  const handleEnroll = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setMessage(null);

    try {
      const data = await enrollInCourse(course.id);
      setEnrolledNow(true);
      setMessage({ type: "success", text: data.message });
    } catch (error) {
      const code = error.response?.status;
      if (code === 401) {
        await refreshUser();
        return;
      }
      if (code === 409) {
        // Already enrolled (for example in another tab). Show the enrolled state.
        setEnrolledNow(true);
        setMessage({ type: "info", text: "You are already enrolled in this course." });
      } else {
        setMessage({ type: "error", text: describeApiError(error) });
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (enrolled) {
    return (
      <div className="space-y-3">
        {message && <StatusMessage variant={message.type}>{message.text}</StatusMessage>}
        {!message && <StatusMessage variant="success">You are enrolled in this course.</StatusMessage>}
        <Link to={`/learn/${course.id}`} className="btn-primary btn-lg w-full">
          <BookOpen className="h-5 w-5" aria-hidden="true" />
          Continue Learning
        </Link>
        <Link to="/my-learning" className="btn-secondary w-full">
          Go to My Learning
        </Link>
      </div>
    );
  }

  if (current?.error) {
    return (
      <div className="space-y-3">
        <StatusMessage variant="error">{current.error}</StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-secondary w-full">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleEnroll}
        disabled={!current || submitting}
        aria-busy={submitting}
        className="btn-primary btn-lg w-full disabled:opacity-60"
      >
        {submitting ? "Enrolling..." : !current ? "Checking..." : "Enroll Now"}
      </button>
      {message && <StatusMessage variant={message.type}>{message.text}</StatusMessage>}
    </div>
  );
}

// Decides what the enrolment area shows for the visitor. The backend still checks everything.
export default function EnrollmentPanel({ course }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  return (
    <div className="mt-5">
      {loading ? (
        <button type="button" disabled className="btn-primary btn-lg w-full opacity-60">
          Loading...
        </button>
      ) : !user ? (
        <>
          {/* Login sends the visitor back to this page afterwards. */}
          <Link to="/login" state={{ from: location }} className="btn-primary btn-lg w-full">
            Enroll Now
          </Link>
          <p className="mt-3 text-xs text-slate-500">You will be asked to log in first.</p>
        </>
      ) : user.role !== "student" ? (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          Only student accounts can enroll in courses.
        </p>
      ) : (
        <StudentEnrollment key={`${user.id}-${course.id}`} course={course} />
      )}
    </div>
  );
}