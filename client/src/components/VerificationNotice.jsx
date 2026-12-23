import StatusMessage from "./StatusMessage.jsx";

// What the employer is told about their company's verification. A rejection shows the admin's reason.
export default function VerificationNotice({ company }) {
  const status = company.verificationStatus;
  if (status === "approved") return <p className="mt-2 text-sm text-slate-600">Your company has been approved.</p>;
  if (status === "rejected") {
    return (
      <div className="mt-3">
        <StatusMessage variant="error" title="Your company was not approved">
          {company.verificationReason ? (
            <>
              Reason from the GBeyond Skills team: <span className="whitespace-pre-wrap break-words">{company.verificationReason}</span>
            </>
          ) : (
            "No reason was given."
          )}
        </StatusMessage>
      </div>
    );
  }
  return <p className="mt-2 text-sm text-slate-600">Your company is waiting for review by the GBeyond Skills team.</p>;
}