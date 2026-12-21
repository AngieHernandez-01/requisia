'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  displayRequirementId,
  nfrCategoryLabel,
  priorityLabel,
  requirementCompletenessLabel,
  requirementKindLabel,
  requirementKindShortLabel,
  reviewStateLabel,
  verificationMethodLabel,
} from '../../features/discovery/export.ts';
import {
  analyzeMoscowBalance,
  matchesRequirementFilters,
  type RequirementKindFilter,
  type RequirementPriorityFilter,
  type RequirementStatusFilter,
} from '../../features/discovery/requirement-filters.ts';
import {
  DEPENDENCY_RELATION_LABELS,
  LIFECYCLE_STATE_OPTIONS,
  lifecycleStateLabel,
  type ProjectObjective,
  type RequirementDependency,
  type RequirementLifecycleState,
} from '../../features/discovery/governance.ts';
import type {
  RequirementChecklistItem,
  RequirementCustomTable,
  RequirementMeasurement,
} from '../../features/discovery/schema.ts';
import {
  formatFlexiblePriority,
  getPrioritizationMeta,
  type FlexiblePriorityData,
  type PrioritizationMethod,
  type ProjectCustomPrioritization,
  type ProjectEnabledTools,
  type WritingSyntax,
} from '../../features/discovery/templates.ts';
import type { CriterionReviewState, RequirementKind, RequirementPriorityCategory } from '../../features/discovery/web.ts';
import { ConfirmDeleteButton } from '../ui/confirm-delete-button.tsx';
import { LayoutGridIcon, SearchIcon, SlidersIcon, TableIcon } from '../ui/icons.tsx';
import {
  RequirementBlocksEditor,
  RequirementRichBlocksView,
  type AttachmentSummary,
} from './requirement-blocks-editor.tsx';
import { RequirementGovernanceEditor } from './requirement-governance-editor.tsx';
import {
  CriterionReviewForm,
  RequirementForm,
  RequirementPriorityForm,
  RequirementQuestionLinksForm,
} from './requirement-forms.tsx';

export interface WorkspaceRequirement {
  readonly id: number;
  readonly codeNumber: number;
  readonly statement: string;
  readonly kind: string;
  readonly nfrCategory?: string | null;
  readonly verificationMethod?: string | null;
  readonly sourceId: string | null;
  readonly sourceTitle: string | null;
  readonly acceptanceCriterion: string | null;
  readonly criterionReviewState: string;
  readonly criterionReviewRevision: number;
  readonly priority: string | null;
  readonly priorityRationale: string | null;
  readonly priorityData?: FlexiblePriorityData | null;
  readonly lifecycleState?: string;
  readonly objectiveId?: string | null;
  readonly dependencies?: readonly RequirementDependency[] | null;
  readonly measurements?: readonly RequirementMeasurement[] | null;
  readonly checklist?: readonly RequirementChecklistItem[] | null;
  readonly customTables?: readonly RequirementCustomTable[] | null;
  readonly questionLinks: readonly { id: string; prompt: string; status: 'open' | 'resolved' }[];
}

export function RequirementsWorkspace({
  projectId,
  requirements,
  sources,
  questions,
  attachments = [],
  objectives = [],
  prioritizationMethod = 'moscow',
  customPrioritization = null,
  writingSyntax = 'free',
  enabledTools,
}: {
  readonly projectId: string;
  readonly requirements: readonly WorkspaceRequirement[];
  readonly sources: readonly { id: string; title: string }[];
  readonly questions: readonly { id: string; prompt: string; status: 'open' | 'resolved' }[];
  readonly attachments?: readonly AttachmentSummary[];
  readonly objectives?: readonly ProjectObjective[];
  readonly prioritizationMethod?: PrioritizationMethod;
  readonly customPrioritization?: ProjectCustomPrioritization | null;
  readonly writingSyntax?: WritingSyntax;
  readonly enabledTools?: ProjectEnabledTools;
}) {
  const blockTabs = (['attachments', 'measurements', 'checklist', 'tables'] as const).filter(
    (key) => !enabledTools || enabledTools[key === 'tables' ? 'customTables' : key],
  );
  const showNfrCategory = enabledTools?.nfrIso25010 ?? true;
  const noPriority = prioritizationMethod === 'none';
  const [view, setView] = useState<'cards' | 'matrix'>('cards');
  const [statusFilter, setStatusFilter] = useState<RequirementStatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<RequirementPriorityFilter>('all');
  const [kindFilter, setKindFilter] = useState<RequirementKindFilter>('all');
  const [lifecycleFilter, setLifecycleFilter] = useState('all');
  const [objectiveFilter, setObjectiveFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const balance = analyzeMoscowBalance(requirements);

  const filtered = requirements.filter((requirement) =>
    matchesRequirementFilters(requirement, {
      status: statusFilter,
      priority: priorityFilter,
      kind: kindFilter,
      lifecycle: lifecycleFilter,
      objectiveId: objectiveFilter,
      query,
    }),
  );

  const activeFilterCount =
    (statusFilter !== 'all' ? 1 : 0) +
    (priorityFilter !== 'all' ? 1 : 0) +
    (kindFilter !== 'all' ? 1 : 0) +
    (lifecycleFilter !== 'all' ? 1 : 0) +
    (objectiveFilter !== 'all' ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0 || query.trim().length > 0;

  function resetFilters() {
    setStatusFilter('all');
    setPriorityFilter('all');
    setKindFilter('all');
    setLifecycleFilter('all');
    setObjectiveFilter('all');
    setQuery('');
  }

  return (
    <section className="panel requirements-panel" aria-labelledby="requirements-heading">
      <div className="section-heading">
        <h2 id="requirements-heading">Requisitos del proyecto</h2>
        <span className="count-pill">
          {hasActiveFilters ? `${filtered.length} de ${requirements.length}` : `${requirements.length} ${requirements.length === 1 ? 'requisito' : 'requisitos'}`}
        </span>
      </div>

      {prioritizationMethod === 'moscow' && balance.prioritizedTotal > 0 && (
        <div className="moscow-balance-card" aria-label="Equilibrio de prioridades MoSCoW">
          <div className="moscow-balance-header">
            <span>Distribución MoSCoW ({balance.prioritizedTotal} priorizados)</span>
            <div className="moscow-counts">
              <span className="moscow-chip chip-must">Must: {balance.must} ({balance.mustPercent}%)</span>
              <span className="moscow-chip chip-should">Should: {balance.should}</span>
              <span className="moscow-chip chip-could">Could: {balance.could}</span>
              <span className="moscow-chip chip-wont">Won&apos;t: {balance.wont}</span>
            </div>
          </div>
          {balance.exceedsSixtyPercent && (
            <p className="moscow-alert" role="note">
              Más del 60% de los requisitos priorizados están en <strong>Must</strong> ({balance.mustPercent}%). Según la regla DSDM del 60%, revisa si alguno tiene alternativa temporal y debería pasar a <strong>Should</strong> o <strong>Could</strong>.
            </p>
          )}
        </div>
      )}

      {requirements.length > 0 && (
        <div className="project-toolbar-card requirements-filter-card">
          <div className="requirements-toolbar">
            <div className="project-search-controls" role="group" aria-label="Buscar y filtrar requisitos">
              <div className="search-input-wrap">
                <SearchIcon size={16} className="search-input-icon" />
                <input
                  type="search"
                  className="filter-search-input"
                  aria-label="Buscar requisitos"
                  placeholder="Buscar por ID o texto…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <button
                type="button"
                className={`secondary-button filter-toggle-btn${filtersOpen || activeFilterCount > 0 ? ' is-active' : ''}`}
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((prev) => !prev)}
              >
                <SlidersIcon size={15} />
                <span>Filtros</span>
                {activeFilterCount > 0 && <span className="trigger-badge">{activeFilterCount}</span>}
              </button>
              {hasActiveFilters && (
                <button type="button" className="secondary-button compact-button" onClick={resetFilters}>
                  Limpiar filtros
                </button>
              )}
            </div>

            <div className="view-toggle" role="group" aria-label="Cambiar vista de requisitos">
            <button
              type="button"
              className={`view-toggle-btn${view === 'cards' ? ' is-active' : ''}`}
              aria-pressed={view === 'cards'}
              onClick={() => setView('cards')}
            >
              <LayoutGridIcon size={15} />
              <span>Tarjetas</span>
            </button>
            <button
              type="button"
              className={`view-toggle-btn${view === 'matrix' ? ' is-active' : ''}`}
              aria-pressed={view === 'matrix'}
              onClick={() => setView('matrix')}
            >
              <TableIcon size={15} />
              <span>Matriz RTM</span>
            </button>
          </div>
          </div>

          {filtersOpen && (
            <div className="project-filters-tray" role="group" aria-label="Filtros de requisitos">
              <label className="filter-field">
                <span>Estado</span>
                <select
                  aria-label="Filtrar por estado"
                  className={statusFilter !== 'all' ? 'is-filtered' : ''}
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value as RequirementStatusFilter)}
                >
                  <option value="all">Todos</option>
                  <option value="incomplete">Solo incompletos</option>
                  <option value="complete">Campos completos</option>
                  <option value="pending_review">Revisión pendiente</option>
                </select>
              </label>

              {!noPriority && (() => {
                const priorityMeta = getPrioritizationMeta(prioritizationMethod);
                const filterLabel =
                  prioritizationMethod === 'moscow'
                    ? 'Filtrar por prioridad MoSCoW'
                    : `Filtrar por prioridad (${customPrioritization?.name || priorityMeta.shortLabel})`;
                return (
                  <label className="filter-field">
                    <span>Prioridad</span>
                    <select
                      aria-label={filterLabel}
                      className={priorityFilter !== 'all' ? 'is-filtered' : ''}
                      value={priorityFilter}
                      onChange={(event) => setPriorityFilter(event.target.value as RequirementPriorityFilter)}
                    >
                      <option value="all">Todas</option>
                      {priorityMeta.mode === 'categorical' && priorityMeta.options ? (
                        priorityMeta.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.short}</option>
                        ))
                      ) : (
                        <option value="prioritized">Priorizados</option>
                      )}
                      <option value="none">Sin priorizar</option>
                    </select>
                  </label>
                );
              })()}

              <label className="filter-field">
                <span>Tipo</span>
                <select
                  aria-label="Filtrar por tipo"
                  className={kindFilter !== 'all' ? 'is-filtered' : ''}
                  value={kindFilter}
                  onChange={(event) => setKindFilter(event.target.value as RequirementKindFilter)}
                >
                  <option value="all">FR y NFR</option>
                  <option value="functional">Funcionales (FR)</option>
                  <option value="non_functional">No funcionales (NFR)</option>
                </select>
              </label>

              <label className="filter-field">
                <span>Ciclo de vida</span>
                <select
                  aria-label="Filtrar por ciclo de vida"
                  className={lifecycleFilter !== 'all' ? 'is-filtered' : ''}
                  value={lifecycleFilter}
                  onChange={(event) => setLifecycleFilter(event.target.value)}
                >
                  <option value="all">Todos</option>
                  {LIFECYCLE_STATE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </label>

              {objectives.length > 0 && (
                <label className="filter-field">
                  <span>Objetivo</span>
                  <select
                    aria-label="Filtrar por objetivo"
                    className={objectiveFilter !== 'all' ? 'is-filtered' : ''}
                    value={objectiveFilter}
                    onChange={(event) => setObjectiveFilter(event.target.value)}
                  >
                    <option value="all">Todos</option>
                    {objectives.map((obj) => (
                      <option key={obj.id} value={obj.id}>{obj.code} · {obj.title.slice(0, 32)}</option>
                    ))}
                    <option value="none">Sin objetivo</option>
                  </select>
                </label>
              )}
            </div>
          )}
        </div>
      )}

      {requirements.length === 0 ? (
        <p className="empty-requirements">
          Aún no hay requisitos. Empieza con un enunciado; puedes añadir la evidencia y el criterio después.
        </p>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <h2>Ningún requisito coincide con estos filtros</h2>
          <p>Ajusta o limpia los filtros para volver a ver todos los requisitos guardados.</p>
        </div>
      ) : view === 'matrix' ? (
        <div className="rtm-table-wrap">
          <table className="rtm-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Tipo</th>
                <th scope="col">Requisito</th>
                <th scope="col">Fuente</th>
                <th scope="col">Preguntas</th>
                {!noPriority && <th scope="col">Prioridad</th>}
                <th scope="col">Revisión de criterio</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((requirement) => {
                const isIncomplete = !requirement.sourceId || !requirement.acceptanceCriterion;
                const kind = (requirement.kind || 'functional') as RequirementKind;
                const priority = requirement.priority
                  ? { category: requirement.priority as RequirementPriorityCategory, rationale: requirement.priorityRationale ?? '' }
                  : undefined;
                return (
                  <tr key={requirement.id}>
                    <td><strong className="req-id-badge">{displayRequirementId(requirement.codeNumber)}</strong></td>
                    <td>
                      <span className={`kind-badge kind-${kind}`} title={requirementKindLabel(kind)}>
                        {requirementKindShortLabel(kind)}
                      </span>
                    </td>
                    <td className="rtm-statement-cell">{requirement.statement}</td>
                    <td>
                      {requirement.sourceId && requirement.sourceTitle
                        ? <Link href={`/projects/${projectId}#source-${requirement.sourceId}`}>{requirement.sourceTitle}</Link>
                        : <span className="rtm-missing">Falta fuente</span>}
                    </td>
                    <td>
                      {requirement.questionLinks.length > 0 ? (
                        <ul className="rtm-question-list">
                          {requirement.questionLinks.map((question) => (
                            <li key={question.id}>
                              <Link href={`/projects/${projectId}#question-${question.id}`}>
                                {question.prompt} ({question.status === 'open' ? 'abierta' : 'resuelta'})
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : <span className="muted">—</span>}
                    </td>
                    {!noPriority && (
                      <td>
                        {(() => {
                          const flex = formatFlexiblePriority(
                            prioritizationMethod,
                            requirement.priorityData,
                            requirement.priority,
                            requirement.priorityRationale,
                          );
                          return (
                            <span className="requirement-priority" data-priority={requirement.priority ?? (flex?.tone ?? 'none')}>
                              <span className="priority-badge" title={flex?.label ?? priorityLabel(priority)}>
                                {flex ? flex.short : 'Sin priorizar'}
                              </span>
                            </span>
                          );
                        })()}
                      </td>
                    )}
                    <td>
                      {requirement.acceptanceCriterion ? (
                        <span className={`criterion-review-status ${requirement.criterionReviewState === 'pending' ? 'pending' : requirement.criterionReviewState === 'reviewed' ? 'reviewed' : ''}`}>
                          {reviewStateLabel(requirement.criterionReviewState as CriterionReviewState)}
                        </span>
                      ) : <span className="rtm-missing">Falta criterio</span>}
                    </td>
                    <td>
                      <span className={isIncomplete ? 'requirement-status incomplete' : 'requirement-status'}>
                        {isIncomplete ? 'Incompleto' : 'Completo'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="requirement-list">
          {filtered.map((requirement) => {
            const isIncomplete = !requirement.sourceId || !requirement.acceptanceCriterion;
            const kind = (requirement.kind || 'functional') as RequirementKind;
            const priority = requirement.priority
              ? { category: requirement.priority as RequirementPriorityCategory, rationale: requirement.priorityRationale ?? '' }
              : undefined;
            const flexPriority = formatFlexiblePriority(
              prioritizationMethod,
              requirement.priorityData,
              requirement.priority,
              requirement.priorityRationale,
            );
            const linkedObjective = requirement.objectiveId
              ? objectives.find((o) => o.id === requirement.objectiveId)
              : undefined;
            const reqDeps = requirement.dependencies ?? [];
            return (
              <li key={requirement.id} className="requirement-item" id={`requirement-${requirement.id}`}>
                <div className="requirement-heading">
                  <div className="requirement-heading-badges">
                    <strong className="req-id-badge">{displayRequirementId(requirement.codeNumber)}</strong>
                    <span className={`kind-badge kind-${kind}`}>{requirementKindLabel(kind)}</span>
                    {requirement.lifecycleState && requirement.lifecycleState !== 'draft' && (
                      <span className={`lifecycle-badge lifecycle-${requirement.lifecycleState}`}>
                        {lifecycleStateLabel(requirement.lifecycleState)}
                      </span>
                    )}
                    {linkedObjective && (
                      <span className="meta-pill" title={linkedObjective.title}>{linkedObjective.code}</span>
                    )}
                    {kind === 'non_functional' && nfrCategoryLabel(requirement.nfrCategory) && (
                      <span className="meta-pill">{nfrCategoryLabel(requirement.nfrCategory)}</span>
                    )}
                    {requirement.verificationMethod && (
                      <span className="meta-pill">Verificación: {verificationMethodLabel(requirement.verificationMethod)}</span>
                    )}
                  </div>
                  <span className={isIncomplete ? 'requirement-status incomplete' : 'requirement-status'}>
                    {requirementCompletenessLabel({
                      hasSource: Boolean(requirement.sourceId),
                      hasCriterion: Boolean(requirement.acceptanceCriterion),
                    })}
                  </span>
                </div>
                <p className="requirement-statement">{requirement.statement}</p>
                {!noPriority && (
                  <p className="requirement-priority" data-priority={requirement.priority ?? (flexPriority?.tone ?? 'none')}>
                    <strong>Prioridad:</strong>{' '}
                    <span className="priority-badge">{flexPriority ? flexPriority.label : priorityLabel(priority)}</span>
                  </p>
                )}
                {!noPriority && (flexPriority?.rationale || requirement.priorityRationale) && (
                  <p className="priority-rationale"><strong>Justificación:</strong> {flexPriority?.rationale || requirement.priorityRationale}</p>
                )}
                {reqDeps.length > 0 && (
                  <div className="req-dependencies-strip" aria-label="Dependencias del requisito">
                    {reqDeps.map((dep, idx) => {
                      const target = requirements.find((r) => r.id === dep.targetRequirementId);
                      const code = target ? displayRequirementId(target.codeNumber) : `REQ-${dep.targetRequirementId}`;
                      return (
                        <a
                          key={`${dep.targetRequirementId}-${dep.relation}-${idx}`}
                          href={`#requirement-${dep.targetRequirementId}`}
                          className={`dep-chip dep-${dep.relation}`}
                          title={dep.note || undefined}
                        >
                          {DEPENDENCY_RELATION_LABELS[dep.relation]} {code}
                        </a>
                      );
                    })}
                  </div>
                )}
                <dl className="requirement-evidence">
                  <div>
                    <dt>Fuente</dt>
                    <dd>{requirement.sourceId && requirement.sourceTitle
                      ? <Link href={`/projects/${projectId}#source-${requirement.sourceId}`}>{requirement.sourceTitle}</Link>
                      : <span className="muted">Falta una fuente de este proyecto</span>}</dd>
                  </div>
                  <div>
                    <dt>Criterio de aceptación</dt>
                    <dd>
                      {requirement.acceptanceCriterion || <span className="muted">Falta definir el criterio</span>}
                      {requirement.questionLinks.length > 0 && (
                        <ul className="requirement-question-links" aria-label="Preguntas vinculadas">
                          {requirement.questionLinks.map((question) => (
                            <li key={question.id}>
                              <Link href={`/projects/${projectId}#question-${question.id}`}>
                                {question.prompt} · {question.status === 'open' ? 'abierta' : 'resuelta'}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </dd>
                  </div>
                </dl>
                <CriterionReviewForm projectId={projectId} requirement={{
                  id: requirement.id,
                  revision: requirement.criterionReviewRevision,
                  acceptanceCriterion: requirement.acceptanceCriterion,
                  state: requirement.criterionReviewState as CriterionReviewState,
                }} />
                <RequirementRichBlocksView
                  projectId={projectId}
                  requirementId={requirement.id}
                  measurements={requirement.measurements ?? []}
                  checklist={requirement.checklist ?? []}
                  customTables={requirement.customTables ?? []}
                  attachments={attachments.filter((att) => att.requirementId === requirement.id)}
                />
                <div className="requirement-actions-grid">
                  <RequirementQuestionLinksForm projectId={projectId} requirement={requirement} questions={questions} />
                  <details className="requirement-edit">
                    <summary>Editar {displayRequirementId(requirement.codeNumber)}</summary>
                    <RequirementForm projectId={projectId} sources={sources} requirement={requirement} writingSyntax={writingSyntax} showNfrCategory={showNfrCategory} />
                  </details>
                  {!noPriority && (
                    <RequirementPriorityForm
                      projectId={projectId}
                      requirement={requirement}
                      prioritizationMethod={prioritizationMethod}
                      customPrioritization={customPrioritization}
                    />
                  )}
                </div>
                <div className="requirement-card-footer">
                  <div className="requirement-footer-tools">
                    {blockTabs.length > 0 && (
                      <RequirementBlocksEditor
                        projectId={projectId}
                        requirementId={requirement.id}
                        requirementCode={displayRequirementId(requirement.codeNumber)}
                        initialMeasurements={requirement.measurements ?? []}
                        initialChecklist={requirement.checklist ?? []}
                        initialTables={requirement.customTables ?? []}
                        attachments={attachments.filter((att) => att.requirementId === requirement.id)}
                        enabledTabs={blockTabs}
                      />
                    )}
                    <RequirementGovernanceEditor
                      projectId={projectId}
                      requirementId={requirement.id}
                      requirementCode={displayRequirementId(requirement.codeNumber)}
                      initialLifecycle={(requirement.lifecycleState || 'draft') as RequirementLifecycleState}
                      initialObjectiveId={requirement.objectiveId ?? null}
                      initialDependencies={reqDeps}
                      objectives={objectives}
                      otherRequirements={requirements.filter((r) => r.id !== requirement.id)}
                    />
                  </div>
                  <ConfirmDeleteButton
                    url={`/api/projects/${projectId}/requirements/${requirement.id}`}
                    label={`Eliminar ${displayRequirementId(requirement.codeNumber)}`}
                    confirmLabel="Confirmar eliminación"
                    toastMessage={`${displayRequirementId(requirement.codeNumber)} eliminado.`}
                    fallbackError="No se pudo eliminar el requisito."
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
