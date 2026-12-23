import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ApplicationCard from "./ApplicationCard.jsx";
import EmptyState from "./EmptyState.jsx";
import Pagination from "./Pagination.jsx";
import StatusMessage from "./StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { KINDS } from "../utils/applicationKinds.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";

const PAGE_SIZE = 6;

// The student's applications of one kind, with loading, empty and error states and paging.
// kind: "job" | "internship".
export default function ApplicationList({ kind }) {
  const config = KINDS[kind];
  const { refreshUser } = useAuth();
  const [page, setPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } or { key, error }
  const [notice, setNotice] = useState(null); // { type, text }

  const requestKey = JSON.stringify([kind, page, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    KINDS[kind]
      .list({ page, limit: PAGE_SIZE }, controller.signal)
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
  }, [requestKey, kind, page, refreshUser]);

  const isCurrent = result !== null && result.key === requestKey;
  const loading = !isCurrent;
  const error = isCurrent ? result.error : undefined;
  const data = result?.data;
  const applications = data?.applications ?? [];

  // After a withdrawal the list is loaded again, so every status shown comes from the server.
  const handleChanged = (change) => {
    setNotice(change);
    setRetryCount((count) => count + 1);
  };

  let body;
  if (error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title={`We could not load your ${config.noun} applications`}>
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
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading your {config.noun} applications...
      </div>
    );
  } else if (applications.length === 0 && data.pagination.total === 0) {
    body = (
      <EmptyState
        title={`You have not applied for any ${config.noun} yet`}
        message={`Browse the ${config.nouns}, open one that suits you and use Apply Now. Your applications will show up here.`}
      >
        <Link to={`/${config.nouns}`} className="btn-primary">
          Explore {config.nouns === "jobs" ? "Jobs" : "Internships"}
        </Link>
      </EmptyState>
    );
  } else if (applications.length === 0) {
    body = (
      <EmptyState title="No applications on this page" message="Go back to the first page to see your applications.">
        <button type="button" onClick={() => setPage(1)} className="btn-primary">
          Back to the first page
        </button>
      </EmptyState>
    );
  } else {
    body = (
      <>
        <p aria-live="polite" className="text-sm text-slate-600">
          {data.pagination.total} {data.pagination.total === 1 ? "application" : "applications"}
        </p>
        <ul aria-busy={loading} className={`mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-60" : ""}`}>
          {applications.map((application) => (
            <ApplicationCard key={application.id} kind={kind} application={application} onChanged={handleChanged} />
          ))}
        </ul>
        <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} disabled={loading} />
      </>
    );
  }

  return (
    <>
      {notice && (
        <div className="mb-6">
          <StatusMessage variant={notice.type}>{notice.text}</StatusMessage>
        </div>
      )}
      {body}
    </>
  );
}