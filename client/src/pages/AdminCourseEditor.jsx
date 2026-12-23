import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AdminLayout from "../components/AdminLayout.jsx";
import CourseForm from "../components/CourseForm.jsx";
import EmptyState from "../components/EmptyState.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { getAdminCourse } from "../services/adminCourseService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { courseToForm, emptyCourseForm } from "../utils/courseForm.js";

function EditCourse({ id }) {
  const { refreshUser } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, course } or { key, notFound, error }

  const requestKey = JSON.stringify([id, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    getAdminCourse(id, controller.signal)
      .then((data) => setResult({ key: requestKey, course: data.course }))
      .catch(async (error) => {
        if (isCanceled(error)) return;
        const code = error.response?.status;
        if (code === 401) {
          await refreshUser();
          return;
        }
        setResult({
          key: requestKey,
          notFound: code === 404 || code === 400, // missing course or a malformed id
          error: describeApiError(error),
        });
      });

    return () => controller.abort();
  }, [requestKey, id, refreshUser]);

  const current = result !== null && result.key === requestKey ? result : null;

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span
          className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand"
          aria-hidden="true"
        />
        Loading course...
      </div>
    );
  } else if (current.notFound) {
    body = (
      <EmptyState title="Course not found" message="This course does not exist or has been deleted.">
        <Link to="/admin/courses" className="btn-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to courses
        </Link>
      </EmptyState>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load this course">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else {
    body = (
      <CourseForm
        key={current.course.id}
        mode="edit"
        courseId={current.course.id}
        initialValues={courseToForm(current.course)}
      />
    );
  }

  return (
    <AdminLayout title="Edit course" subtitle="Update the course details. Changes are saved when you press the button.">
      {body}
    </AdminLayout>
  );
}

export default function AdminCourseEditor({ mode }) {
  const { id } = useParams();

  if (mode === "create") {
    return (
      <AdminLayout
        title="Add a course"
        subtitle="New courses are saved as drafts unless you tick “Published”."
      >
        <CourseForm mode="create" initialValues={emptyCourseForm} />
      </AdminLayout>
    );
  }

  return <EditCourse key={id} id={id} />;
}