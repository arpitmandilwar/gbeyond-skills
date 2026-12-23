import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BadgeCheck, ShieldAlert, XCircle } from "lucide-react";
import { verifyCertificate } from "../services/certificateService.js";
import { describeApiError, isCanceled } from "../utils/apiError.js";
import { formatDate } from "../utils/profile.js";

function Row({ label, children }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="break-words text-sm font-semibold text-navy">{children}</dd>
    </div>
  );
}

export default function VerifyCertificate() {
  const { certificateId = "" } = useParams();
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null); // { key, certificate } | { key, invalid } | { key, error }

  const requestKey = JSON.stringify([certificateId, retryCount]);

  useEffect(() => {
    const controller = new AbortController();

    verifyCertificate(certificateId, controller.signal)
      .then((data) => setResult({ key: requestKey, certificate: data.certificate }))
      .catch((error) => {
        if (isCanceled(error)) return;
        const status = error.response?.status;
        // 400 = not a certificate ID at all, 404 = a well-formed ID that was never issued.
        if (status === 400 || status === 404) setResult({ key: requestKey, invalid: true });
        else setResult({ key: requestKey, error: describeApiError(error) });
      });

    return () => controller.abort();
  }, [requestKey, certificateId]);

  const isCurrent = result !== null && result.key === requestKey;
  const outcome = isCurrent ? result : null;

  let body;
  if (!outcome) {
    body = (
      <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
        <span
          className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand"
          aria-hidden="true"
        />
        Checking the certificate...
      </div>
    );
  } else if (outcome.invalid) {
    body = (
      <div className="card p-6 sm:p-8" role="alert">
        <div className="flex items-start gap-4">
          <XCircle className="h-8 w-8 shrink-0 text-red-600" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-navy">Invalid certificate</h2>
            <p className="mt-2 text-slate-600">
              We could not find a GBeyond Skills certificate with this ID. Please check the ID for typing mistakes
              and try again.
            </p>
            <p className="mt-3 break-all text-sm text-slate-500">ID entered: {certificateId}</p>
          </div>
        </div>
      </div>
    );
  } else if (outcome.error) {
    body = (
      <div className="space-y-4">
        <div className="card p-6" role="alert">
          <h2 className="text-lg font-bold text-navy">We could not check this certificate</h2>
          <p className="mt-2 text-slate-600">{outcome.error}</p>
        </div>
        <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-primary">
          Try again
        </button>
      </div>
    );
  } else {
    const certificate = outcome.certificate;
    const valid = certificate.valid;
    body = (
      <div className="card overflow-hidden">
        <div
          className={`flex items-start gap-4 p-6 sm:p-8 ${valid ? "bg-success-soft" : "bg-red-50"}`}
          role="status"
        >
          {valid ? (
            <BadgeCheck className="h-8 w-8 shrink-0 text-success" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-8 w-8 shrink-0 text-red-600" aria-hidden="true" />
          )}
          <div>
            <h2 className={`text-xl font-bold ${valid ? "text-success" : "text-red-700"}`}>
              {valid ? "Valid certificate" : "Revoked certificate"}
            </h2>
            <p className="mt-1 text-sm text-slate-700">
              {valid
                ? "This certificate was issued by GBeyond Skills and is valid."
                : "This certificate was issued by GBeyond Skills but has been revoked. It is no longer valid."}
            </p>
          </div>
        </div>

        <dl className="divide-y divide-slate-100 px-6 sm:px-8">
          <Row label="Certificate ID">{certificate.certificateId}</Row>
          <Row label="Name on certificate">{certificate.studentName}</Row>
          <Row label="Course">{certificate.courseTitle}</Row>
          <Row label="Issue date">{formatDate(certificate.issuedAt)}</Row>
          <Row label="Issued by">{certificate.issuer}</Row>
        </dl>

        <p className="border-t border-slate-100 p-6 text-xs text-slate-500 sm:px-8">
          This is a GBeyond Skills course completion certificate. It is not an accredited academic qualification.
        </p>
      </div>
    );
  }

  return (
    <section className="section">
      <div className="container-page max-w-3xl">
        <p className="eyebrow">Certificate verification</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
          Verify a certificate
        </h1>
        <div className="mt-8">{body}</div>
        <p className="mt-6 text-sm text-slate-600">
          <Link to="/" className="text-brand underline underline-offset-2">
            Back to GBeyond Skills
          </Link>
        </p>
      </div>
    </section>
  );
}