export function ProgressBar({
  label,
  value,
  total,
  detail,
}: {
  readonly label: string;
  readonly value: number;
  readonly total: number;
  readonly detail: string;
}) {
  const percent = total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <div className="progress-card">
      <div className="progress-header">
        <span className="progress-label">{label}</span>
        <span className="progress-meta">{detail} · <strong>{percent}%</strong></span>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
