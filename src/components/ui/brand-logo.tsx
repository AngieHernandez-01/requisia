export function BrandLogo({ size = 32 }: { readonly size?: number }) {
  return (
    <svg
      className="brand-logo"
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="req-bg" x1="3" y1="2" x2="33" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="52%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>
        <linearGradient id="req-sheen" x1="6" y1="2" x2="22" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="req-accent" x1="16" y1="19" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
      </defs>
      {/* Squircle base */}
      <rect x="1" y="1" width="34" height="34" rx="9.5" fill="url(#req-bg)" />
      <rect x="1.5" y="1.5" width="33" height="33" rx="9" stroke="url(#req-sheen)" strokeWidth="1" />
      {/* Subtle blueprint corner guide */}
      <path d="M6.5 10.5V7.5C6.5 6.95 6.95 6.5 7.5 6.5H10.5" stroke="#FFFFFF" strokeOpacity="0.26" strokeWidth="1.25" strokeLinecap="round" />
      {/* Sculptural geometric R */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M11 9.5C11 8.67 11.67 8 12.5 8H19.4C23.38 8 26.2 10.48 26.2 14.15C26.2 17.56 23.7 19.95 20.05 20.22L15.1 20.25V26.5C15.1 27.33 14.43 28 13.6 28H12.5C11.67 28 11 27.33 11 26.5V9.5ZM15.1 11.75V16.65H19.15C21.02 16.65 22.15 15.66 22.15 14.2C22.15 12.74 21.02 11.75 19.15 11.75H15.1Z"
        fill="#FFFFFF"
      />
      {/* Precision verification leg / check accent */}
      <path
        d="M18.6 21.1L22.55 25.45L27.2 20.1"
        stroke="url(#req-accent)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
