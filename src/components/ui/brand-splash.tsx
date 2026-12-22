'use client';

import { useEffect, useId, useState } from 'react';

const SPLASH_SESSION_KEY = 'requisia-splash-seen';

export function AnimatedBrandMark({
  size = 84,
  loop = false,
}: {
  readonly size?: number;
  readonly loop?: boolean;
}) {
  const gradId = useId();
  const accentId = `${gradId}-accent`;

  return (
    <svg
      className={`brand-mark-animated${loop ? ' is-looping' : ''}`}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="6" x2="33" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5B76FF" />
          <stop offset="52%" stopColor="#8B6BFF" />
          <stop offset="100%" stopColor="#C084FC" />
        </linearGradient>
        <linearGradient id={accentId} x1="15" y1="20" x2="35" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#D89BFF" />
        </linearGradient>
      </defs>

      {/* 1. Drawn upper R stem & bowl stroke */}
      <path
        className="r-anim-bowl"
        d="M9 16.5V8.2H20.3C24.2 8.2 26.8 10.4 26.8 13.7C26.8 16.8 24.4 18.8 20.6 19.1"
        stroke={`url(#${gradId})`}
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={100}
      />

      {/* 2. Left step chevrons cascading down */}
      <path
        className="r-anim-step r-anim-step-1"
        d="M6.5 14.2L9 16.6L11.5 14.2V16.2L9 18.6L6.5 16.2V14.2Z"
        fill={`url(#${gradId})`}
      />
      <path
        className="r-anim-step r-anim-step-2"
        d="M6.5 19.6L9 22L11.5 19.6V24.5L9 26.9L6.5 24.5V19.6Z"
        fill={`url(#${gradId})`}
      />
      <path
        className="r-anim-step r-anim-step-3"
        d="M6.5 27.9L9 30.3L11.5 27.9V34H6.5V27.9Z"
        fill={`url(#${gradId})`}
      />

      {/* 3. Checkmark-arrow leg tracing into its final place */}
      <path
        className="r-anim-leg"
        d="M15.4 19.8L21.3 30.2C21.8 31.1 23 31.2 23.7 30.5L31.4 22.8"
        stroke={`url(#${accentId})`}
        strokeWidth="4.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={100}
      />

      {/* 4. Arrowhead landing at tip */}
      <path
        className="r-anim-arrow"
        d="M27.3 20.7L34.4 19.3L33 26.4L27.3 20.7Z"
        fill={`url(#${accentId})`}
      />
    </svg>
  );
}

export function AppLaunchSplash() {
  const [phase, setPhase] = useState<'hidden' | 'visible' | 'fading'>('hidden');

  useEffect(() => {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (window.sessionStorage.getItem(SPLASH_SESSION_KEY)) return;
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      return;
    }

    setPhase('visible');
    const fadeTimer = window.setTimeout(() => setPhase('fading'), 1150);
    const hideTimer = window.setTimeout(() => setPhase('hidden'), 1500);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (phase === 'hidden') return null;

  return (
    <div
      className={`app-splash${phase === 'fading' ? ' is-fading' : ''}`}
      role="status"
      aria-label="Cargando Requisia"
    >
      <div className="app-splash-inner">
        <AnimatedBrandMark size={84} />
        <span className="app-splash-wordmark">Requisia</span>
      </div>
    </div>
  );
}
