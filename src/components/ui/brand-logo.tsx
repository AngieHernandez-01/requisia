import { useId } from 'react';

export function BrandLogo({ size = 32 }: { readonly size?: number }) {
  const gradId = useId();
  const accentId = `${gradId}-accent`;

  return (
    <svg
      className="brand-logo"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="6" x2="33" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F6BFF" />
          <stop offset="52%" stopColor="#7C5CFF" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
        <linearGradient id={accentId} x1="15" y1="20" x2="35" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#C084FC" />
        </linearGradient>
      </defs>

      {/* Upper R bowl + top chevron segment */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6.5 6H20.5C25.5 6 29 9.2 29 13.7C29 17.6 26.2 20.5 22.1 21.1L20.8 17.2C23.1 16.9 24.4 15.6 24.4 13.7C24.4 11.6 22.9 10.3 20.2 10.3H11.5V16.2L9 18.6L6.5 16.2V6Z"
        fill={`url(#${gradId})`}
      />

      {/* Middle step chevron */}
      <path
        d="M6.5 19.6L9 22L11.5 19.6V24.5L9 26.9L6.5 24.5V19.6Z"
        fill={`url(#${gradId})`}
      />

      {/* Base step chevron */}
      <path
        d="M6.5 27.9L9 30.3L11.5 27.9V34H6.5V27.9Z"
        fill={`url(#${gradId})`}
      />

      {/* Checkmark-arrow leg */}
      <path
        d="M15.4 19.8L21.3 30.2C21.8 31.1 23 31.2 23.7 30.5L31.4 22.8"
        stroke={`url(#${accentId})`}
        strokeWidth="4.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M27.3 20.7L34.4 19.3L33 26.4L27.3 20.7Z"
        fill={`url(#${accentId})`}
      />
    </svg>
  );
}
