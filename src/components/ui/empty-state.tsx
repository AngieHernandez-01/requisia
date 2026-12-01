export function EmptyState({
  title,
  description,
  role,
  ariaLabel,
}: {
  readonly title: string;
  readonly description: string;
  readonly role?: string;
  readonly ariaLabel?: string;
}) {
  return (
    <div className="empty-state" role={role} aria-label={ariaLabel}>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}
