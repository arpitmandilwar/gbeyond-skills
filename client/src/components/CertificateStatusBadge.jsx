export default function CertificateStatusBadge({ status }) {
  const revoked = status === "revoked";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        revoked ? "bg-red-50 text-red-700" : "bg-success-soft text-success"
      }`}
    >
      {revoked ? "Revoked" : "Valid"}
    </span>
  );
}