import { useEffect, useState } from "react";
import { Pencil } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout.jsx";
import ProfileEditForm from "../components/ProfileEditForm.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import useAuth from "../hooks/useAuth.js";
import { getProfile } from "../services/userService.js";

function Detail({ label, children }) {
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-6">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words text-sm font-medium text-navy sm:text-right">{children}</dd>
    </div>
  );
}

export default function Profile() {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loadState, setLoadState] = useState("loading"); // loading | ready | error
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");

  // The profile is read from the backend (MongoDB), not taken from stale browser state.
  useEffect(() => {
    let cancelled = false;

    getProfile()
      .then((data) => {
        if (cancelled) return;
        setProfile(data.user);
        setLoadState("ready");
      })
      .catch(async (error) => {
        if (cancelled) return;
        if (error.response?.status === 401) {
          // Expired session: clearing it sends the student to the login page.
          await refreshUser();
          return;
        }
        setLoadState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [attempt, refreshUser]);

  const retry = () => {
    setLoadState("loading");
    setAttempt((count) => count + 1);
  };

  const handleSaved = (updated, message) => {
    setProfile(updated);
    setEditing(false);
    setNotice(message);
  };

  const startEditing = () => {
    setNotice("");
    setEditing(true);
  };

  return (
    <DashboardLayout
      eyebrow="Student account"
      title="My profile"
      subtitle="View and update your details. Your email address and account type cannot be changed."
      actions={
        loadState === "ready" && !editing ? (
          <button type="button" onClick={startEditing} className="btn-primary w-full shrink-0 sm:w-auto">
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit Profile
          </button>
        ) : null
      }
    >
      {notice && (
        <div className="mb-6">
          <StatusMessage variant="success">{notice}</StatusMessage>
        </div>
      )}

      {loadState === "loading" && (
        <div className="flex items-center gap-3 py-10 text-slate-600" role="status" aria-live="polite">
          <span
            className="h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-brand"
            aria-hidden="true"
          />
          Loading your profile...
        </div>
      )}

      {loadState === "error" && (
        <div className="space-y-4">
          <StatusMessage variant="error">
            We could not load your profile. Check that the backend is running and try again.
          </StatusMessage>
          <button type="button" onClick={retry} className="btn-secondary">
            Try again
          </button>
        </div>
      )}

      {loadState === "ready" && profile && (
        <div className="card p-6 sm:p-8">
          {editing ? (
            <ProfileEditForm profile={profile} onCancel={() => setEditing(false)} onSaved={handleSaved} />
          ) : (
            <dl className="divide-y divide-slate-100">
              <Detail label="Full name">{profile.fullName}</Detail>
              <Detail label="Email address">{profile.email}</Detail>
              <Detail label="Phone number">{profile.phone}</Detail>
              <Detail label="College">{profile.college}</Detail>
              <Detail label="Degree">{profile.degree}</Detail>
              <Detail label="Graduation year">{profile.graduationYear}</Detail>
              <Detail label="Skills">
                {profile.skills.length > 0 ? (
                  <ul className="flex flex-wrap gap-2 sm:justify-end">
                    {profile.skills.map((skill) => (
                      <li
                        key={skill}
                        className="rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand"
                      >
                        {skill}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="font-normal text-slate-500">No skills added yet.</span>
                )}
              </Detail>
            </dl>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}