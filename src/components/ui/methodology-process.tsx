import type { ProcessStepStatus } from '../../features/discovery/methodology.ts';

/** Compact strip with the methodology's steps; done steps are checked. */
export function MethodologyProcess({
  name,
  steps,
}: {
  readonly name: string;
  readonly steps: readonly ProcessStepStatus[];
}) {
  if (steps.length === 0) return null;
  const doneCount = steps.filter((step) => step.done).length;
  return (
    <section className="methodology-process" aria-label={`Proceso ${name}: ${doneCount} de ${steps.length} pasos completos`}>
      <span className="methodology-process-label">Proceso {name}</span>
      <ol>
        {steps.map((step, index) => (
          <li key={step.label} className={step.done ? 'is-done' : ''} title={step.done ? 'Completo' : step.hint}>
            <span aria-hidden="true">{step.done ? '✓' : index + 1}</span>
            {step.label}
            <span className="sr-only">{step.done ? ' (completo)' : ' (pendiente)'}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
