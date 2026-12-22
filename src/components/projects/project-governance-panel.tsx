'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  APPROVAL_STATUS_LABELS,
  computeRiskSeverity,
  RISK_SCALE_LABELS,
  RISK_SEVERITY_LABELS,
  STAKEHOLDER_LEVEL_LABELS,
  VERSION_STATUS_LABELS,
  type ApprovalStatus,
  type DocumentVersionStatus,
  type ProjectApprovalSignoff,
  type ProjectDocumentVersion,
  type ProjectGovernanceData,
  type ProjectObjective,
  type ProjectRisk,
  type ProjectStakeholder,
  type RiskScale,
  type StakeholderDecisionLevel,
} from '../../features/discovery/governance.ts';
import { getMethodologyProfile } from '../../features/discovery/methodology.ts';
import type { ProjectMethodology } from '../../features/discovery/templates.ts';
import { SlideDrawer } from '../ui/slide-drawer.tsx';
import { showToast } from '../ui/toast.tsx';

export type GovTab = 'objectives' | 'risks' | 'stakeholders' | 'versions';

/** Today's date in the user's time zone (toISOString would give the UTC date). */
function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function nextId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function linesToList(text: string): string[] {
  return text.split('\n').map((l) => l.trim()).filter(Boolean);
}

export function ProjectGovernancePanel({
  projectId,
  governance,
  methodology = 'hybrid',
  trigger,
}: {
  readonly projectId: string;
  readonly governance: ProjectGovernanceData;
  readonly methodology?: ProjectMethodology;
  /** Renders only a button that opens the editor on one tab (used outside the panel). */
  readonly trigger?: { readonly label: string; readonly tab: GovTab; readonly primary?: boolean };
}) {
  const profile = getMethodologyProfile(methodology);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<GovTab>('objectives');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Local editable drafts initialized on open
  const [generalObjective, setGeneralObjective] = useState(governance.generalObjective ?? '');
  const [objectives, setObjectives] = useState<ProjectObjective[]>([...(governance.objectives ?? [])]);
  const [inScopeText, setInScopeText] = useState((governance.inScope ?? []).join('\n'));
  const [outOfScopeText, setOutOfScopeText] = useState((governance.outOfScope ?? []).join('\n'));
  const [doneText, setDoneText] = useState((governance.definitionOfDone ?? []).join('\n'));
  const [risks, setRisks] = useState<ProjectRisk[]>([...(governance.risks ?? [])]);
  const [stakeholders, setStakeholders] = useState<ProjectStakeholder[]>([...(governance.stakeholders ?? [])]);
  const [versions, setVersions] = useState<ProjectDocumentVersion[]>([...(governance.versions ?? [])]);
  const [signoffs, setSignoffs] = useState<ProjectApprovalSignoff[]>([...(governance.signoffs ?? [])]);

  function openTab(target: GovTab) {
    setGeneralObjective(governance.generalObjective ?? '');
    setObjectives([...(governance.objectives ?? [])]);
    setInScopeText((governance.inScope ?? []).join('\n'));
    setOutOfScopeText((governance.outOfScope ?? []).join('\n'));
    setDoneText((governance.definitionOfDone ?? []).join('\n'));
    setRisks([...(governance.risks ?? [])]);
    setStakeholders([...(governance.stakeholders ?? [])]);
    setVersions([...(governance.versions ?? [])]);
    setSignoffs([...(governance.signoffs ?? [])]);
    setTab(target);
    setError('');
    setOpen(true);
  }

  async function savePatch(patch: Record<string, unknown>, message: string) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/projects/${projectId}/governance`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? 'No se pudo guardar la gobernanza.');
        return;
      }
      showToast(message);
      router.refresh();
    } catch {
      setError('Error de red al guardar los cambios.');
    } finally {
      setBusy(false);
    }
  }

  const savedObjectives = governance.objectives ?? [];
  const savedRisks = governance.risks ?? [];
  const savedStakeholders = governance.stakeholders ?? [];
  const savedVersions = governance.versions ?? [];
  const savedSignoffs = governance.signoffs ?? [];
  const criticalRisks = savedRisks.filter((r) => computeRiskSeverity(r.probability, r.impact) === 'critical').length;

  const drawer = (
      <SlideDrawer open={open} title="Gobernanza y análisis formal" onClose={() => setOpen(false)}>
        <div className="drawer-tabs" role="tablist" aria-label="Secciones de gobernanza">
          <button type="button" role="tab" aria-selected={tab === 'objectives'} className={tab === 'objectives' ? 'drawer-tab active' : 'drawer-tab'} onClick={() => { setTab('objectives'); setError(''); }}>
            Objetivos ({objectives.length})
          </button>
          <button type="button" role="tab" aria-selected={tab === 'risks'} className={tab === 'risks' ? 'drawer-tab active' : 'drawer-tab'} onClick={() => { setTab('risks'); setError(''); }}>
            Riesgos ({risks.length})
          </button>
          <button type="button" role="tab" aria-selected={tab === 'stakeholders'} className={tab === 'stakeholders' ? 'drawer-tab active' : 'drawer-tab'} onClick={() => { setTab('stakeholders'); setError(''); }}>
            Stakeholders ({stakeholders.length})
          </button>
          <button type="button" role="tab" aria-selected={tab === 'versions'} className={tab === 'versions' ? 'drawer-tab active' : 'drawer-tab'} onClick={() => { setTab('versions'); setError(''); }}>
            Versiones ({versions.length})
          </button>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        {tab === 'objectives' && (
          <div className="drawer-section">
            <label className="drawer-field-label">
              <span>{profile.goalLabel === 'Objetivo general' ? 'Objetivo general del proyecto' : profile.goalLabel}</span>
              <textarea
                rows={2}
                maxLength={2000}
                placeholder="Ej. Estandarizar el proceso de préstamo de equipos eliminando choques de horario."
                value={generalObjective}
                onChange={(e) => setGeneralObjective(e.target.value)}
              />
            </label>

            <div className="drawer-rows-stack">
              <strong className="rich-block-title">Objetivos específicos (trazables desde requisitos)</strong>
              {objectives.map((obj, idx) => (
                <div key={obj.id} className="glossary-edit-card">
                  <div className="gov-obj-row">
                    <input
                      type="text"
                      aria-label={`Código objetivo ${idx + 1}`}
                      value={obj.code}
                      maxLength={20}
                      onChange={(e) =>
                        setObjectives((prev) => prev.map((o, i) => (i === idx ? { ...o, code: e.target.value } : o)))
                      }
                    />
                    <input
                      type="text"
                      aria-label={`Título objetivo ${idx + 1}`}
                      placeholder="Objetivo específico verificable"
                      maxLength={300}
                      value={obj.title}
                      onChange={(e) =>
                        setObjectives((prev) => prev.map((o, i) => (i === idx ? { ...o, title: e.target.value } : o)))
                      }
                    />
                    <button type="button" className="danger-link-button" aria-label={`Quitar objetivo ${idx + 1}`} onClick={() => setObjectives((prev) => prev.filter((_, i) => i !== idx))}>✕</button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setObjectives((prev) => [
                    ...prev,
                    { id: nextId('obj'), code: `OBJ-${prev.length + 1}`, title: '' },
                  ])
                }
              >
                + Agregar objetivo específico
              </button>
            </div>

            <label className="drawer-field-label">
              <span>Dentro de alcance (In-Scope · uno por línea)</span>
              <textarea rows={2} value={inScopeText} onChange={(e) => setInScopeText(e.target.value)} placeholder="Ej. Reservas web y aprobación técnica" />
            </label>
            <label className="drawer-field-label">
              <span>Fuera de alcance (Out-of-Scope · uno por línea)</span>
              <textarea rows={2} value={outOfScopeText} onChange={(e) => setOutOfScopeText(e.target.value)} placeholder="Ej. App móvil nativa o cobros en línea" />
            </label>

            {profile.usesDefinitionOfDone && (
              <label className="drawer-field-label">
                <span>{methodology === 'kanban' ? 'Definición de terminado' : 'Definition of Done'} (una condición por línea)</span>
                <textarea rows={3} value={doneText} onChange={(e) => setDoneText(e.target.value)} placeholder="Ej. Criterios de aceptación verificados&#10;Revisado por el Product Owner" />
              </label>
            )}

            <button
              type="button"
              className="primary-button"
              disabled={busy}
              onClick={() =>
                savePatch(
                  {
                    generalObjective: generalObjective.trim() || null,
                    objectives: objectives.filter((o) => o.title.trim()),
                    inScope: linesToList(inScopeText),
                    outOfScope: linesToList(outOfScopeText),
                    ...(profile.usesDefinitionOfDone ? { definitionOfDone: linesToList(doneText) } : {}),
                  },
                  'Objetivos y alcance guardados.',
                )
              }
            >
              {busy ? 'Guardando…' : 'Guardar objetivos y alcance'}
            </button>
          </div>
        )}

        {tab === 'risks' && (
          <div className="drawer-section">
            <div className="drawer-rows-stack">
              {risks.map((risk, idx) => {
                const sev = computeRiskSeverity(risk.probability, risk.impact);
                return (
                  <div key={risk.id} className="glossary-edit-card">
                    <div className="glossary-edit-top">
                      <input
                        type="text"
                        aria-label={`Descripción del riesgo ${idx + 1}`}
                        placeholder="Descripción del riesgo"
                        value={risk.title}
                        onChange={(e) => setRisks((prev) => prev.map((r, i) => (i === idx ? { ...r, title: e.target.value } : r)))}
                      />
                      <button type="button" className="danger-link-button" aria-label={`Quitar riesgo ${idx + 1}`} onClick={() => setRisks((prev) => prev.filter((_, i) => i !== idx))}>✕</button>
                    </div>
                    <div className="priority-metrics-grid">
                      <label>
                        <span>Probabilidad</span>
                        <select value={risk.probability} onChange={(e) => setRisks((prev) => prev.map((r, i) => (i === idx ? { ...r, probability: e.target.value as RiskScale } : r)))}>
                          <option value="low">Baja</option>
                          <option value="medium">Media</option>
                          <option value="high">Alta</option>
                        </select>
                      </label>
                      <label>
                        <span>Impacto</span>
                        <select value={risk.impact} onChange={(e) => setRisks((prev) => prev.map((r, i) => (i === idx ? { ...r, impact: e.target.value as RiskScale } : r)))}>
                          <option value="low">Bajo</option>
                          <option value="medium">Medio</option>
                          <option value="high">Alto</option>
                        </select>
                      </label>
                      <div className="drawer-field-label">
                        <span>Nivel calculado</span>
                        <span className={`risk-badge risk-${sev}`}>{RISK_SEVERITY_LABELS[sev]}</span>
                      </div>
                    </div>
                    <input
                      type="text"
                      aria-label={`Responsable del riesgo ${idx + 1}`}
                      placeholder="Responsable (opcional)"
                      value={risk.owner ?? ''}
                      onChange={(e) => setRisks((prev) => prev.map((r, i) => (i === idx ? { ...r, owner: e.target.value } : r)))}
                    />
                    <textarea
                      rows={2}
                      aria-label={`Plan de mitigación del riesgo ${idx + 1}`}
                      placeholder="Plan de mitigación o contingencia…"
                      value={risk.mitigation}
                      onChange={(e) => setRisks((prev) => prev.map((r, i) => (i === idx ? { ...r, mitigation: e.target.value } : r)))}
                    />
                  </div>
                );
              })}
            </div>
            <div className="drawer-actions-row">
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setRisks((prev) => [
                    ...prev,
                    { id: nextId('risk'), title: '', probability: 'medium', impact: 'high', mitigation: '', owner: '' },
                  ])
                }
              >
                + Agregar riesgo
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={busy}
                onClick={() => savePatch({ risks: risks.filter((r) => r.title.trim() || r.mitigation.trim()) }, 'Matriz de riesgos guardada.')}
              >
                {busy ? 'Guardando…' : 'Guardar riesgos'}
              </button>
            </div>
          </div>
        )}

        {tab === 'stakeholders' && (
          <div className="drawer-section">
            <div className="drawer-rows-stack">
              {stakeholders.map((stk, idx) => (
                <div key={stk.id} className="glossary-edit-card">
                  <div className="glossary-edit-top">
                    <input
                      type="text"
                      aria-label={`Nombre del interesado ${idx + 1}`}
                      placeholder="Nombre o grupo (ej. Dirección de Operaciones)"
                      value={stk.name}
                      onChange={(e) => setStakeholders((prev) => prev.map((s, i) => (i === idx ? { ...s, name: e.target.value } : s)))}
                    />
                    <button type="button" className="danger-link-button" aria-label={`Quitar interesado ${idx + 1}`} onClick={() => setStakeholders((prev) => prev.filter((_, i) => i !== idx))}>✕</button>
                  </div>
                  <div className="priority-metrics-grid">
                    <input
                      type="text"
                      aria-label={`Rol del interesado ${idx + 1}`}
                      placeholder="Rol, opcional (ej. Sponsor, Jurado, Arquitecto)"
                      value={stk.role}
                      onChange={(e) => setStakeholders((prev) => prev.map((s, i) => (i === idx ? { ...s, role: e.target.value } : s)))}
                    />
                    <select
                      aria-label={`Nivel de decisión del interesado ${idx + 1}`}
                      value={stk.decisionLevel}
                      onChange={(e) => setStakeholders((prev) => prev.map((s, i) => (i === idx ? { ...s, decisionLevel: e.target.value as StakeholderDecisionLevel } : s)))}
                    >
                      {Object.entries(STAKEHOLDER_LEVEL_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    aria-label={`Interés del interesado ${idx + 1}`}
                    placeholder="Interés o expectativa principal (opcional)"
                    value={stk.interest ?? ''}
                    onChange={(e) => setStakeholders((prev) => prev.map((s, i) => (i === idx ? { ...s, interest: e.target.value } : s)))}
                  />
                </div>
              ))}
            </div>
            <div className="drawer-actions-row">
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setStakeholders((prev) => [
                    ...prev,
                    { id: nextId('stk'), name: '', role: '', decisionLevel: 'key_user', interest: '' },
                  ])
                }
              >
                + Agregar stakeholder
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={busy}
                onClick={() => savePatch({ stakeholders: stakeholders.filter((s) => s.name.trim()) }, 'Matriz de stakeholders guardada.')}
              >
                {busy ? 'Guardando…' : 'Guardar stakeholders'}
              </button>
            </div>
          </div>
        )}

        {tab === 'versions' && (
          <div className="drawer-section">
            <strong className="rich-block-title">Historial de versiones del documento</strong>
            <div className="drawer-rows-stack">
              {versions.map((ver, idx) => (
                <div key={ver.id} className="glossary-edit-card">
                  <div className="priority-metrics-grid">
                    <input type="text" aria-label={`Código de la versión ${idx + 1}`} placeholder="v1.0" value={ver.version} onChange={(e) => setVersions((prev) => prev.map((v, i) => (i === idx ? { ...v, version: e.target.value } : v)))} />
                    <input type="date" aria-label={`Fecha de la versión ${idx + 1}`} value={ver.date} onChange={(e) => setVersions((prev) => prev.map((v, i) => (i === idx ? { ...v, date: e.target.value } : v)))} />
                    <select aria-label={`Estado de la versión ${idx + 1}`} value={ver.status} onChange={(e) => setVersions((prev) => prev.map((v, i) => (i === idx ? { ...v, status: e.target.value as DocumentVersionStatus } : v)))}>
                      {Object.entries(VERSION_STATUS_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <div className="glossary-edit-top">
                    <input type="text" aria-label={`Autor de la versión ${idx + 1}`} placeholder="Autor" value={ver.author} onChange={(e) => setVersions((prev) => prev.map((v, i) => (i === idx ? { ...v, author: e.target.value } : v)))} />
                    <button type="button" className="danger-link-button" aria-label={`Quitar versión ${idx + 1}`} onClick={() => setVersions((prev) => prev.filter((_, i) => i !== idx))}>✕</button>
                  </div>
                  <input type="text" aria-label={`Resumen de cambios de la versión ${idx + 1}`} placeholder="Resumen de cambios" value={ver.summary} onChange={(e) => setVersions((prev) => prev.map((v, i) => (i === idx ? { ...v, summary: e.target.value } : v)))} />
                </div>
              ))}
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setVersions((prev) => [
                    ...prev,
                    { id: nextId('ver'), version: `v0.${prev.length + 1}`, date: localToday(), author: '', summary: '', status: 'draft' },
                  ])
                }
              >
                + Agregar versión
              </button>
            </div>

            <strong className="rich-block-title">Tabla de aprobación y firmas (SRS)</strong>
            <div className="drawer-rows-stack">
              {signoffs.map((sig, idx) => (
                <div key={sig.id} className="glossary-edit-card">
                  <div className="glossary-edit-top">
                    <input type="text" aria-label={`Nombre del aprobador ${idx + 1}`} placeholder="Nombre del aprobador" value={sig.name} onChange={(e) => setSignoffs((prev) => prev.map((s, i) => (i === idx ? { ...s, name: e.target.value } : s)))} />
                    <button type="button" className="danger-link-button" aria-label={`Quitar aprobador ${idx + 1}`} onClick={() => setSignoffs((prev) => prev.filter((_, i) => i !== idx))}>✕</button>
                  </div>
                  <div className="priority-metrics-grid">
                    <input type="text" aria-label={`Cargo del aprobador ${idx + 1}`} placeholder="Cargo / Rol" value={sig.role} onChange={(e) => setSignoffs((prev) => prev.map((s, i) => (i === idx ? { ...s, role: e.target.value } : s)))} />
                    <select aria-label={`Estado de aprobación ${idx + 1}`} value={sig.status} onChange={(e) => setSignoffs((prev) => prev.map((s, i) => (i === idx ? { ...s, status: e.target.value as ApprovalStatus } : s)))}>
                      {Object.entries(APPROVAL_STATUS_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                    <input type="date" aria-label={`Fecha de aprobación ${idx + 1}`} value={sig.date ?? ''} onChange={(e) => setSignoffs((prev) => prev.map((s, i) => (i === idx ? { ...s, date: e.target.value } : s)))} />
                  </div>
                </div>
              ))}
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setSignoffs((prev) => [
                    ...prev,
                    { id: nextId('sig'), name: '', role: '', status: 'pending', date: '' },
                  ])
                }
              >
                + Agregar aprobador / firmante
              </button>
            </div>

            <button
              type="button"
              className="primary-button"
              disabled={busy}
              onClick={() =>
                savePatch(
                  {
                    versions: versions.filter((v) => v.version.trim() || v.summary.trim()),
                    signoffs: signoffs.filter((s) => s.name.trim() || s.role.trim()),
                  },
                  'Versiones y aprobaciones guardadas.',
                )
              }
            >
              {busy ? 'Guardando…' : 'Guardar versiones y firmas'}
            </button>
          </div>
        )}
      </SlideDrawer>
  );

  if (trigger) {
    return (
      <>
        <button
          type="button"
          className={trigger.primary ? 'primary-button compact-button next-step-cta' : 'secondary-button compact-button'}
          onClick={() => openTab(trigger.tab)}
        >
          {trigger.label}
        </button>
        {drawer}
      </>
    );
  }

  return (
    <section className="panel governance-panel" id="project-governance" aria-labelledby="governance-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">PMI · ISO 29148 · ANÁLISIS FORMAL</p>
          <h2 id="governance-heading">Objetivos, Riesgos, Stakeholders y Versiones</h2>
        </div>
        <button type="button" className="secondary-button compact-button" onClick={() => openTab('objectives')}>
          Gestionar gobernanza
        </button>
      </div>

      <div className="gov-summary-grid">
        <button type="button" className="gov-tile" onClick={() => openTab('objectives')}>
          <span className="gov-tile-label">Objetivos y alcance</span>
          <strong>{savedObjectives.length} {savedObjectives.length === 1 ? 'objetivo' : 'objetivos'}</strong>
          <small>{governance.generalObjective ? `${profile.goalLabel} definido` : `Sin ${profile.goalLabel.toLowerCase()}`}</small>
        </button>
        <button type="button" className="gov-tile" onClick={() => openTab('risks')}>
          <span className="gov-tile-label">Matriz de riesgos</span>
          <strong>{savedRisks.length} {savedRisks.length === 1 ? 'riesgo' : 'riesgos'}</strong>
          <small>{criticalRisks > 0 ? `${criticalRisks} crítico(s)` : 'Probabilidad × Impacto'}</small>
        </button>
        <button type="button" className="gov-tile" onClick={() => openTab('stakeholders')}>
          <span className="gov-tile-label">Stakeholders</span>
          <strong>{savedStakeholders.length} {savedStakeholders.length === 1 ? 'interesado' : 'interesados'}</strong>
          <small>Roles y nivel de decisión</small>
        </button>
        <button type="button" className="gov-tile" onClick={() => openTab('versions')}>
          <span className="gov-tile-label">Versiones y firmas</span>
          <strong>{savedVersions.length} v · {savedSignoffs.length} firmas</strong>
          <small>{savedVersions[savedVersions.length - 1]?.version ?? 'Sin historial aún'}</small>
        </button>
      </div>

      {(governance.generalObjective || savedObjectives.length > 0) && (
        <div className="gov-preview-block">
          {governance.generalObjective && (
            <p className="gov-general-obj"><strong>{profile.goalLabel}:</strong> {governance.generalObjective}</p>
          )}
          {savedObjectives.length > 0 && (
            <ul className="gov-compact-list">
              {savedObjectives.map((obj) => (
                <li key={obj.id}>
                  <span className="meta-pill">{obj.code}</span> {obj.title}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {savedRisks.length > 0 && (
        <div className="gov-preview-block">
          <h3 className="rich-block-title">Matriz de riesgos ({savedRisks.length})</h3>
          <div className="table-scroll">
            <table className="measurements-table">
              <thead>
                <tr>
                  <th>Riesgo</th>
                  <th>Prob.</th>
                  <th>Impacto</th>
                  <th>Nivel</th>
                  <th>Mitigación</th>
                </tr>
              </thead>
              <tbody>
                {savedRisks.map((risk) => {
                  const sev = computeRiskSeverity(risk.probability, risk.impact);
                  return (
                    <tr key={risk.id}>
                      <td><strong>{risk.title}</strong>{risk.owner ? <div className="muted">{risk.owner}</div> : null}</td>
                      <td>{RISK_SCALE_LABELS[risk.probability]}</td>
                      <td>{RISK_SCALE_LABELS[risk.impact]}</td>
                      <td><span className={`risk-badge risk-${sev}`}>{RISK_SEVERITY_LABELS[sev]}</span></td>
                      <td>{risk.mitigation}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {drawer}
    </section>
  );
}
