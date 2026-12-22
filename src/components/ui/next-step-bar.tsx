import Link from 'next/link';
import type { ReactNode } from 'react';

export function NextStepBar({
  stageLabel,
  summary,
  actionLabel,
  href,
  action,
}: {
  readonly stageLabel: string;
  readonly summary: string;
  readonly actionLabel: string;
  readonly href: string;
  /** Replaces the default link, e.g. a button that opens the drawer where the step is done. */
  readonly action?: ReactNode;
}) {
  return (
    <aside className="next-step-bar" aria-label={stageLabel}>
      <div className="next-step-copy">
        <span className="next-step-kicker">{stageLabel}</span>
        <p>{summary}</p>
      </div>
      {action ?? (
        <Link href={href} className="primary-button compact-button next-step-cta">
          {actionLabel}
        </Link>
      )}
    </aside>
  );
}
