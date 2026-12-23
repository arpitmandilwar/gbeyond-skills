export default function Logo({ className = "h-9 w-9" }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="14" fill="#101D38" />
      <path
        d="M43.3 20.7A16 16 0 1 0 48 32H35"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="50" cy="16" r="4.5" fill="#16A34A" />
    </svg>
  );
}