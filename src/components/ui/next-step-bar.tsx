import Link from 'next/link';

export function NextStepBar({
  stageLabel,
  summary,
  actionLabel,
  href,
}: {
  readonly stageLabel: string;
  readonly summary: string;
  readonly actionLabel: string;
  readonly href: string;
}) {
  return (
    <aside className="next-step-bar" aria-label={stageLabel}>
      <div className="next-step-copy">
        <span className="next-step-kicker">{stageLabel}</span>
        <p>{summary}</p>
      </div>
      <Link href={href} className="primary-button compact-button next-step-cta">
        {actionLabel}
      </Link>
    </aside>
  );
}
