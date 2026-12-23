import { useRef, useState } from "react";
import StatusMessage from "./StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { KINDS } from "../utils/applicationKinds.js";
import { describeApiError } from "../utils/apiError.js";

// A withdraw button with an "are you sure" step. onChanged({ type, text }) tells the page to reload.
// kind: "job" (the default) or "internship".
export default function WithdrawControl({ application, onChanged, kind = "job" }) {
  const config = KINDS[kind];
  const { refreshUser } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const busyRef = useRef(false); // blocks a second click before React re-renders

  const handleWithdraw = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const data = await config.withdraw(application.id);
      onChanged({ type: "success", text: data.message });
    } catch (err) {
      const code = err.response?.status;
      if (code === 401) {
        await refreshUser(); // the session expired
      } else if (code === 404 || code === 409) {
        // Changed in another tab, or no longer withdrawable. Reload to show the real state.
        onChanged({ type: "info", text: describeApiError(err) });
      } else {
        setError(describeApiError(err));
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="btn-secondary w-full">
        Withdraw application
      </button>
    );
  }

  return (
    <div role="group" aria-label="Confirm withdrawal" className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4">
      <p className="text-sm text-red-900">
        Withdraw this application? You will not be able to apply for this {config.noun} again.
      </p>
      {error && <StatusMessage variant="error">{error}</StatusMessage>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={handleWithdraw}
          disabled={busy}
          aria-busy={busy}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
        >
          {busy ? "Withdrawing..." : "Yes, withdraw"}
        </button>
        <button type="button" onClick={() => setConfirming(false)} disabled={busy} className="btn-secondary flex-1">
          Keep application
        </button>
      </div>
    </div>
  );
}