import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import EmployerLayout from "../components/EmployerLayout.jsx";
import EmployerListingForm from "../components/EmployerListingForm.jsx";
import ListingStatusBadge from "../components/ListingStatusBadge.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { getCompany } from "../services/employerService.js";
import { getListing } from "../services/employerListingService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { KINDS } from "../utils/employerListings.js";

// /employer/jobs/new, /employer/jobs/:id/edit, and the same for internships.
export default function EmployerListingEditor({ kind }) {
  const config = KINDS[kind];
  const { id } = useParams();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, company, listing } | { key, noCompany } | { key, notFound } | { key, error }

  const requestKey = JSON.stringify([kind, id ?? "new", retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    (async () => {
      let company;
      try {
        ({ company } = await getCompany(signal));
      } catch (error) {
        if (isCanceled(error)) return;
        // 404 from the company route means the employer has no company yet.
        setResult(error.response?.status === 404 ? { key: requestKey, noCompany: true } : { key: requestKey, error: describeApiError(error) });
        return;
      }
      try {
        const listing = id ? (await getListing(kind, id, signal))[kind] : null;
        setResult({ key: requestKey, company, listing });
      } catch (error) {
        if (isCanceled(error)) return;
        // 404 or 400 means the listing does not exist or is not theirs (the server answers both the same way).
        const status = error.response?.status;
        setResult(status === 404 || status === 400 ? { key: requestKey, notFound: true } : { key: requestKey, error: describeApiError(error) });
      }
    })();
    return () => controller.abort();
  }, [requestKey, kind, id]);

  const current = result !== null && result.key === requestKey ? result : null;
  const title = id ? `Edit ${config.noun}` : `Post a ${config.noun}`;

  let body;
  if (!current) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand" aria-hidden="true" />
        Loading...
      </div>
    );
  } else if (current.error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load this page">
          {current.error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else if (current.noCompany) {
    body = (
      <StatusMessage variant="info" title="Create your company profile first">
        Your {config.noun} is shown with your company name, so add your company details before posting.{" "}
        <Link to="/employer/company-profile" className="font-semibold text-brand hover:underline">
          Go to Company Profile
        </Link>
      </StatusMessage>
    );
  } else if (current.notFound) {
    body = (
      <StatusMessage variant="error" title={`${config.Noun} not found`}>
        This {config.noun} does not exist, or it does not belong to your company.{" "}
        <Link to={config.path} className="font-semibold text-brand hover:underline">
          Back to {config.heading}
        </Link>
      </StatusMessage>
    );
  } else if (current.listing?.status === "closed") {
    body = (
      <StatusMessage variant="info" title={`This ${config.noun} is closed`}>
        A closed {config.noun} cannot be edited.{" "}
        <Link to={config.path} className="font-semibold text-brand hover:underline">
          Back to {config.heading}
        </Link>
      </StatusMessage>
    );
  } else {
    const { listing, company } = current;
    body = (
      <div className="space-y-6">
        {listing && (
          <div className="card flex flex-wrap items-center gap-3 p-4">
            <span className="text-sm font-semibold text-navy">Status</span>
            <ListingStatusBadge status={listing.status} />
          </div>
        )}
        {listing?.status === "rejected" && (
          <StatusMessage variant="error" title="This listing was rejected">
            {listing.moderationNote || "No reason was given."} Update it and submit it again for approval.
          </StatusMessage>
        )}
        <EmployerListingForm key={listing?.id ?? "new"} kind={kind} company={company} listing={listing} />
      </div>
    );
  }

  return (
    <EmployerLayout eyebrow="Employer account" title={title} subtitle={`Saved ${config.plural} are private until you submit them and an admin approves them.`}>
      {body}
    </EmployerLayout>
  );
}