import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AdminLayout from "../components/AdminLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import InternshipForm from "../components/InternshipForm.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { getAdminInternship } from "../services/adminInternshipService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { emptyInternshipForm, internshipToForm } from "../utils/internshipForm.js";

function EditInternship({ id }) {
  const { refreshUser } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, internship } or { key, notFound, error }

  const requestKey = JSON.stringify([id, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    getAdminInternship(id, controller.signal)
      .then((data) => setResult({ key: requestKey, internship: data.internship }))
      .catch(async (error) => {
        if (isCanceled(error)) return;
        const code = error.response?.status;
        if (code === 401) {
          await refreshUser();
          return;
        }
        setResult({ key: requestKey, notFound: code === 404 || code === 400, error: describeApiError(error) });
      });

    return () => controller.abort();
  }, [requestKey, id, refreshUser]);

  const current = result !== null && result.key === requestKey ? result : null;

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading internship...
      </div>
    );
  } else if (current.notFound) {
    body = (
      <EmptyState title="Internship not found" message="This internship does not exist or has been deleted.">
        <Link to="/admin/internships" className="btn-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to internships
        </Link>
      </EmptyState>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load this internship">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else {
    body = <InternshipForm key={current.internship.id} mode="edit" internshipId={current.internship.id} initialValues={internshipToForm(current.internship)} />;
  }

  return (
    <AdminLayout title="Edit internship" subtitle="Update the internship details. Approval and publishing are changed from the internships list.">
      {body}
    </AdminLayout>
  );
}

export default function AdminInternshipEditor({ mode }) {
  const { id } = useParams();

  if (mode === "create") {
    return (
      <AdminLayout title="Add an internship" subtitle="New internships start as pending and are hidden from the public until approved and published.">
        <InternshipForm mode="create" initialValues={emptyInternshipForm} />
      </AdminLayout>
    );
  }

  return <EditInternship key={id} id={id} />;
}