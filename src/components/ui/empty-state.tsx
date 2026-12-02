import type { ReactNode } from 'react';

export function EmptyState({
  title,
  description,
  role,
  ariaLabel,
  children,
}: {
  readonly title: string;
  readonly description: string;
  readonly role?: string;
  readonly ariaLabel?: string;
  readonly children?: ReactNode;
}) {
  return (
    <div className="empty-state" role={role} aria-label={ariaLabel}>
      <div className="empty-state-icon" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
        </svg>
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </div>
  );
}
