'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { displayRequirementId } from '../../features/discovery/export.ts';
import {
  DEPENDENCY_RELATION_LABELS,
  LIFECYCLE_STATE_OPTIONS,
  type DependencyRelation,
  type ProjectObjective,
  type RequirementDependency,
  type RequirementLifecycleState,
} from '../../features/discovery/governance.ts';
import { SlideDrawer } from '../ui/slide-drawer.tsx';
import { showToast } from '../ui/toast.tsx';

export function RequirementGovernanceEditor({
  projectId,
  requirementId,
  requirementCode,
  initialLifecycle,
  initialObjectiveId,
  initialDependencies,
  objectives,
  otherRequirements,
}: {
  readonly projectId: string;
  readonly requirementId: number;
  readonly requirementCode: string;
  readonly initialLifecycle: RequirementLifecycleState;
  readonly initialObjectiveId: string | null;
  readonly initialDependencies: readonly RequirementDependency[];
  readonly objectives: readonly ProjectObjective[];
  readonly otherRequirements: readonly { id: number; codeNumber: number; statement: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [lifecycleState, setLifecycleState] = useState<RequirementLifecycleState>(initialLifecycle);
  const [objectiveId, setObjectiveId] = useState<string>(initialObjectiveId ?? '');
  const [dependencies, setDependencies] = useState<RequirementDependency[]>([...initialDependencies]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function openDrawer() {
    setLifecycleState(initialLifecycle);
    setObjectiveId(initialObjectiveId ?? '');
    setDependencies([...initialDependencies]);
    setError('');
    setOpen(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/projects/${projectId}/requirements/${requirementId}/governance`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          lifecycleState,
          objectiveId: objectiveId || null,
          dependencies,
        }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? 'No se pudo guardar el ciclo y dependencias.');
        return;
      }
      showToast('Ciclo de vida y dependencias guardados.');
      setOpen(false);
      router.refresh();
    } catch {
      setError('Error de red al guardar los cambios.');
    } finally {
      setBusy(false);
    }
  }

  const count = initialDependencies.length + (initialObjectiveId ? 1 : 0);

  return (
    <>
      <button type="button" className="secondary-button rich-blocks-trigger" onClick={openDrawer}>
        Ciclo y dependencias
        {count > 0 && <span className="trigger-badge">{count}</span>}
      </button>

      <SlideDrawer open={open} title={`Ciclo y trazabilidad · ${requirementCode}`} onClose={() => setOpen(false)}>
        <form className="drawer-editor-form" onSubmit={save}>
          <label>
            <span>Estado del ciclo de vida (ISO 29148)</span>
            <select
              value={lifecycleState}
              onChange={(e) => setLifecycleState(e.target.value as RequirementLifecycleState)}
            >
              {LIFECYCLE_STATE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>
          </label>

          <label>
            <span>Objetivo del proyecto que cumple</span>
            <select value={objectiveId} onChange={(e) => setObjectiveId(e.target.value)}>
              <option value="">Sin objetivo vinculado</option>
              {objectives.map((obj) => (
                <option key={obj.id} value={obj.id}>
                  {obj.code} · {obj.title}
                </option>
              ))}
            </select>
          </label>

          <div className="drawer-rows-stack">
            <strong className="rich-block-title">Dependencias y conflictos entre requisitos</strong>
            {otherRequirements.length === 0 ? (
              <p className="muted">Crea al menos otro requisito en el proyecto para registrar dependencias o conflictos.</p>
            ) : (
              <>
                {dependencies.map((dep, idx) => (
                  <div key={`${dep.targetRequirementId}-${dep.relation}-${idx}`} className="glossary-edit-card">
                    <div className="priority-metrics-grid">
                      <select
                        aria-label={`Relación ${idx + 1}`}
                        value={dep.relation}
                        onChange={(e) =>
                          setDependencies((prev) =>
                            prev.map((d, i) => (i === idx ? { ...d, relation: e.target.value as DependencyRelation } : d)),
                          )
                        }
                      >
                        {Object.entries(DEPENDENCY_RELATION_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                      <select
                        aria-label={`Requisito destino ${idx + 1}`}
                        value={dep.targetRequirementId}
                        onChange={(e) =>
                          setDependencies((prev) =>
                            prev.map((d, i) => (i === idx ? { ...d, targetRequirementId: Number(e.target.value) } : d)),
                          )
                        }
                      >
                        {otherRequirements.map((req) => (
                          <option key={req.id} value={req.id}>
                            {displayRequirementId(req.codeNumber)} · {req.statement.slice(0, 60)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="glossary-edit-top">
                      <input
                        type="text"
                        placeholder="Nota de impacto (opcional)"
                        maxLength={240}
                        value={dep.note ?? ''}
                        onChange={(e) =>
                          setDependencies((prev) =>
                            prev.map((d, i) => (i === idx ? { ...d, note: e.target.value } : d)),
                          )
                        }
                      />
                      <button
                        type="button"
                        className="danger-link-button"
                        onClick={() => setDependencies((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    setDependencies((prev) => [
                      ...prev,
                      { targetRequirementId: otherRequirements[0]!.id, relation: 'depends_on', note: '' },
                    ])
                  }
                >
                  + Agregar dependencia o conflicto
                </button>
              </>
            )}
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button type="submit" className="primary-button" disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar ciclo y dependencias'}
          </button>
        </form>
      </SlideDrawer>
    </>
  );
}
