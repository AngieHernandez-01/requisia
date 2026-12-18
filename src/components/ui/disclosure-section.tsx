import type { ReactNode, RefObject } from 'react';

export function DisclosureSection({
  className,
  summary,
  badge,
  detailsRef,
  dataContextDetails,
  children,
}: {
  readonly className: string;
  readonly summary: string;
  readonly badge?: string;
  readonly detailsRef?: RefObject<HTMLDetailsElement | null>;
  readonly dataContextDetails?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <details
      ref={detailsRef}
      className={className}
      {...(dataContextDetails ? { 'data-context-details': '' } : {})}
    >
      <summary>
        {summary}
        {badge ? <> <span>{badge}</span></> : null}
      </summary>
      {children}
    </details>
  );
}
