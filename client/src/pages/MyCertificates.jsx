import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Award, Download } from "lucide-react";
import CertificateStatusBadge from "../components/CertificateStatusBadge.jsx";
import DashboardLayout from "../components/DashboardLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { downloadCertificatePdf, listMyCertificates } from "../services/certificateService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { certificateFileName, saveBlob } from "../utils/download.js";
import { formatDate } from "../utils/profile.js";

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-navy">{children}</dd>
    </div>
  );
}

function CertificateCard({ certificate, expanded, onToggle, onDownload, downloading }) {
  const revoked = certificate.status === "revoked";
  const detailsId = `certificate-details-${certificate.certificateId}`;

  return (
    <li className="card p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 gap-4">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"
            aria-hidden="true"
          >
            <Award className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-words text-lg font-bold text-navy">{certificate.courseTitle}</h2>
              <CertificateStatusBadge status={certificate.status} />
            </div>
            <p className="mt-1 text-sm text-slate-600">Issued on {formatDate(certificate.issuedAt)}</p>
            <p className="mt-1 break-all text-xs text-slate-500">Certificate ID: {certificate.certificateId}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onDownload(certificate)}
            disabled={downloading || revoked}
            title={revoked ? "A revoked certificate cannot be downloaded" : undefined}
            className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {downloading ? "Preparing PDF..." : "Download PDF"}
          </button>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={detailsId}
            className="btn-secondary"
          >
            {expanded ? "Hide details" : "View details"}
          </button>
        </div>
      </div>

      {revoked && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          This certificate has been revoked and is no longer valid.
        </p>
      )}

      {expanded && (
        <dl id={detailsId} className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <Detail label="Name on certificate">{certificate.studentName}</Detail>
          <Detail label="Course">{certificate.courseTitle}</Detail>
          <Detail label="Issue date">{formatDate(certificate.issuedAt)}</Detail>
          <Detail label="Completion">{certificate.completionPercentage}%</Detail>
          <Detail label="Certificate ID">{certificate.certificateId}</Detail>
          <Detail label="Issued by">GBeyond Skills</Detail>
          <div className="sm:col-span-2">
            <Detail label="Verification link">
              <Link
                to={`/verify-certificate/${certificate.certificateId}`}
                className="text-brand underline underline-offset-2"
              >
                {certificate.verificationUrl}
              </Link>
            </Detail>
          </div>
        </dl>
      )}
    </li>
  );
}

export default function MyCertificates() {
  const { refreshUser } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, data } or { key, error }
  const [expandedId, setExpandedId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const downloadingRef = useRef(false);

  const requestKey = String(retryCount);

  useEffect(() => {
    const controller = new AbortController();

    listMyCertificates(controller.signal)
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
  }, [requestKey, refreshUser]);

  const isCurrent = result !== null && result.key === requestKey;
  const error = isCurrent ? result.error : undefined;
  const certificates = result?.data?.certificates ?? [];

  const handleDownload = async (certificate) => {
    if (downloadingRef.current) return; // ignore a second click while a download is running
    downloadingRef.current = true;
    setDownloadingId(certificate.certificateId);
    setDownloadError("");
    try {
      const blob = await downloadCertificatePdf(certificate.certificateId);
      saveBlob(blob, certificateFileName(certificate.certificateId));
    } catch (failure) {
      if (failure.response?.status === 401) {
        await refreshUser();
        return;
      }
      setDownloadError(describeApiError(failure));
    } finally {
      downloadingRef.current = false;
      setDownloadingId(null);
    }
  };

  let body;
  if (error) {
    body = (
      <div className="space-y-4">
        <StatusMessage variant="error" title="We could not load your certificates">
          {error}
        </StatusMessage>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else if (!isCurrent && !result) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span
          className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand"
          aria-hidden="true"
        />
        Loading your certificates...
      </div>
    );
  } else if (certificates.length === 0) {
    body = (
      <EmptyState
        title="You have not earned a certificate yet"
        message="Finish every lesson of a course you are enrolled in. When the course reaches 100%, you can generate your certificate from My Learning."
      >
        <Link to="/my-learning" className="btn-primary">
          Go to My Learning
        </Link>
      </EmptyState>
    );
  } else {
    body = (
      <>
        {downloadError && (
          <div className="mb-4">
            <StatusMessage variant="error" title="The download failed">
              {downloadError}
            </StatusMessage>
          </div>
        )}
        <p aria-live="polite" className="text-sm text-slate-600">
          {certificates.length} {certificates.length === 1 ? "certificate" : "certificates"}
        </p>
        <ul className="mt-4 space-y-4">
          {certificates.map((certificate) => (
            <CertificateCard
              key={certificate.id}
              certificate={certificate}
              expanded={expandedId === certificate.id}
              onToggle={() => setExpandedId((current) => (current === certificate.id ? null : certificate.id))}
              onDownload={handleDownload}
              downloading={downloadingId === certificate.certificateId}
            />
          ))}
        </ul>
      </>
    );
  }

  return (
    <DashboardLayout
      eyebrow="Student account"
      title="My Certificates"
      subtitle="Certificates for the GBeyond Skills courses you have completed."
    >
      {body}
    </DashboardLayout>
  );
}