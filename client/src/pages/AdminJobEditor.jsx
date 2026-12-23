import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AdminLayout from "../components/AdminLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import JobForm from "../components/JobForm.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { getAdminJob } from "../services/adminJobService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { emptyJobForm, jobToForm } from "../utils/jobForm.js";

function EditJob({ id }) {
  const { refreshUser } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, job } or { key, notFound, error }

  const requestKey = JSON.stringify([id, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    getAdminJob(id, controller.signal)
      .then((data) => setResult({ key: requestKey, job: data.job }))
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
        Loading job...
      </div>
    );
  } else if (current.notFound) {
    body = (
      <EmptyState title="Job not found" message="This job does not exist or has been deleted.">
        <Link to="/admin/jobs" className="btn-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to jobs
        </Link>
      </EmptyState>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load this job">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else {
    body = <JobForm key={current.job.id} mode="edit" jobId={current.job.id} initialValues={jobToForm(current.job)} />;
  }

  return (
    <AdminLayout title="Edit job" subtitle="Update the job details. Approval and publishing are changed from the jobs list.">
      {body}
    </AdminLayout>
  );
}

export default function AdminJobEditor({ mode }) {
  const { id } = useParams();

  if (mode === "create") {
    return (
      <AdminLayout title="Add a job" subtitle="New jobs start as pending and are hidden from the public until approved and published.">
        <JobForm mode="create" initialValues={emptyJobForm} />
      </AdminLayout>
    );
  }

  return <EditJob key={id} id={id} />;
}