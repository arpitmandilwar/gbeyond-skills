export default function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 520 440"
      className="h-auto w-full max-w-lg"
      role="img"
      aria-label="Illustration of a student learning on a laptop, with orbiting icons for code, projects and career growth"
    >
      {/* soft background */}
      <circle cx="260" cy="220" r="190" fill="#EAF1FF" />
      <circle cx="260" cy="220" r="140" fill="#DCE8FF" />

      {/* orbits */}
      <ellipse
        cx="260"
        cy="220"
        rx="230"
        ry="90"
        fill="none"
        stroke="#2563EB"
        strokeOpacity="0.35"
        strokeWidth="2"
        strokeDasharray="6 8"
        transform="rotate(-18 260 220)"
      />
      <ellipse
        cx="260"
        cy="220"
        rx="200"
        ry="150"
        fill="none"
        stroke="#101D38"
        strokeOpacity="0.15"
        strokeWidth="2"
        transform="rotate(28 260 220)"
      />

      {/* laptop */}
      <rect x="170" y="170" width="180" height="115" rx="10" fill="#101D38" />
      <rect x="180" y="180" width="160" height="95" rx="5" fill="#FFFFFF" />
      <rect x="150" y="285" width="220" height="14" rx="7" fill="#1B2D52" />
      {/* code lines on screen */}
      <rect x="192" y="194" width="50" height="6" rx="3" fill="#2563EB" />
      <rect x="192" y="208" width="95" height="6" rx="3" fill="#CBD5E1" />
      <rect x="204" y="222" width="70" height="6" rx="3" fill="#16A34A" />
      <rect x="204" y="236" width="100" height="6" rx="3" fill="#CBD5E1" />
      <rect x="192" y="250" width="40" height="6" rx="3" fill="#2563EB" />

      {/* student */}
      <circle cx="260" cy="120" r="26" fill="#F5C9A5" />
      <path d="M234 114c4-22 48-22 52 0-10-8-42-8-52 0z" fill="#101D38" />
      <path d="M225 170c0-22 18-34 35-34s35 12 35 34v6H225z" fill="#2563EB" />

      {/* graduation cap */}
      <path d="M260 78l46 18-46 18-46-18z" fill="#101D38" />
      <path d="M236 108v14c0 6 48 6 48 0v-14" fill="none" stroke="#101D38" strokeWidth="5" />
      <line x1="306" y1="96" x2="306" y2="122" stroke="#16A34A" strokeWidth="3" />

      {/* orbiting badge: code */}
      <g transform="translate(64 120)">
        <rect width="78" height="56" rx="14" fill="#FFFFFF" stroke="#E2E8F0" />
        <text x="39" y="36" textAnchor="middle" fontSize="22" fontWeight="700" fill="#2563EB" fontFamily="Inter, sans-serif">
          {"</>"}
        </text>
      </g>

      {/* orbiting badge: projects */}
      <g transform="translate(390 90)">
        <rect width="78" height="56" rx="14" fill="#FFFFFF" stroke="#E2E8F0" />
        <rect x="18" y="14" width="18" height="12" rx="3" fill="#16A34A" />
        <rect x="42" y="14" width="18" height="12" rx="3" fill="#2563EB" />
        <rect x="18" y="30" width="42" height="12" rx="3" fill="#101D38" />
      </g>

      {/* orbiting badge: growth */}
      <g transform="translate(392 300)">
        <rect width="78" height="56" rx="14" fill="#FFFFFF" stroke="#E2E8F0" />
        <polyline
          points="16,40 32,28 44,34 62,14"
          fill="none"
          stroke="#16A34A"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points="52,14 62,14 62,24"
          fill="none"
          stroke="#16A34A"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* orbiting badge: briefcase */}
      <g transform="translate(58 300)">
        <rect width="78" height="56" rx="14" fill="#FFFFFF" stroke="#E2E8F0" />
        <rect x="22" y="20" width="34" height="22" rx="4" fill="#101D38" />
        <path d="M32 20v-4a3 3 0 013-3h8a3 3 0 013 3v4" fill="none" stroke="#101D38" strokeWidth="3" />
        <rect x="22" y="28" width="34" height="3" fill="#2563EB" />
      </g>

      {/* small planets */}
      <circle cx="470" cy="215" r="9" fill="#16A34A" />
      <circle cx="40" cy="230" r="7" fill="#2563EB" />
    </svg>
  );
}