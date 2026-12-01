export function BrandLogo({ size = 30 }: { readonly size?: number }) {
  return (
    <svg
      className="brand-logo"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="requisia-logo-bg" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="8.5" fill="url(#requisia-logo-bg)" />
      <rect x="1.5" y="1.5" width="29" height="29" rx="8" stroke="rgba(255,255,255,0.22)" />
      {/* Traceability lines */}
      <path
        d="M9.5 10.5H17.5C19.7091 10.5 21.5 12.2909 21.5 14.5C21.5 16.7091 19.7091 18.5 17.5 18.5H13.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 10.5V22"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M15.8 18.5L21.5 22.2"
        stroke="#C7D2FE"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Connected nodes */}
      <circle cx="9.5" cy="10.5" r="2.2" fill="#FFFFFF" />
      <circle cx="21.5" cy="22.2" r="2.3" fill="#6EE7B7" />
    </svg>
  );
}
