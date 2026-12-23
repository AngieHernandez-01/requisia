'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  displayRequirementId,
  missingLabel,
  nfrCategoryLabel,
  requirementKindLabel,
  requirementKindShortLabel,
  verificationMethodLabel,
} from '../../features/discovery/export.ts';
import { getMethodologyProfile, requirementMissing } from '../../features/discovery/methodology.ts';
import { analyzeRequirementQuality, qualityHintShortLabel } from '../../features/discovery/requirement-quality.ts';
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
  currentPriorityData,
  formatFlexiblePriority,
  getPrioritizationMeta,
  sortByPriority,
  stalePriorityLabel,
  type FlexiblePriorityData,
  type PrioritizationMethod,
  type ProjectCustomPrioritization,
  type ProjectEnabledTools,
  type ProjectMethodology,
  type WritingSyntax,
} from '../../features/discovery/templates.ts';
import type { CriterionReviewState, RequirementKind } from '../../features/discovery/web.ts';
import { ConfirmDeleteButton } from '../ui/confirm-delete-button.tsx';
import { FormError } from '../ui/form-feedback.tsx';
import { KanbanIcon, LayoutGridIcon, SearchIcon, SlidersIcon, TableIcon } from '../ui/icons.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';
import {
  RequirementBlocksEditor,
  RequirementRichBlocksView,
  type AttachmentSummary,
} from './requirement-blocks-editor.tsx';
import { RequirementGovernanceEditor } from './requirement-governance-editor.tsx';
import {
  CriterionReviewForm,
  RequirementEditDrawer,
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
  methodology = 'hybrid',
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
  readonly methodology?: ProjectMethodology;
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
  const profile = getMethodologyProfile(methodology);
  const readiness = { methodology, prioritizationMethod, enabledTools: enabledTools ?? null };
  const missingOf = (requirement: WorkspaceRequirement) => requirementMissing(requirement, readiness);
  type WorkspaceView = 'cards' | 'matrix' | 'board';
  const [view, setViewState] = useState<WorkspaceView>(profile.boardView ? 'board' : 'cards');
  const viewKey = `requisia-view-${projectId}`;
  // Restore the last view after mount (localStorage is not available during server rendering).
  useEffect(() => {
    const saved = window.localStorage.getItem(viewKey);
    if (saved === 'cards' || saved === 'matrix' || (saved === 'board' && profile.boardView)) setViewState(saved);
  }, [viewKey, profile.boardView]);
  function setView(next: WorkspaceView) {
    setViewState(next);
    try { window.localStorage.setItem(viewKey, next); } catch { /* private mode: the view just is not remembered */ }
  }
  const [statusFilter, setStatusFilter] = useState<RequirementStatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<RequirementPriorityFilter>('all');
  const [kindFilter, setKindFilter] = useState<RequirementKindFilter>('all');
  const [lifecycleFilter, setLifecycleFilter] = useState('all');
  const [objectiveFilter, setObjectiveFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'method' | 'priority' | 'code' | 'state'>('method');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const balance = analyzeMoscowBalance(
    requirements.map((r) => ({ priority: currentPriorityData(r, prioritizationMethod)?.value ?? null })),
  );

  // 'method': Scrum and Kanban work from an ordered backlog; other methodologies keep creation order.
  const byCode = [...requirements].sort((a, b) => a.codeNumber - b.codeNumber);
  const lifecycleRank = (state: string | null | undefined) => LIFECYCLE_STATE_OPTIONS.findIndex((opt) => opt.id === (state || 'draft'));
  const ordered =
    sortBy === 'code' ? byCode
      : sortBy === 'state' ? [...byCode].sort((a, b) => lifecycleRank(a.lifecycleState) - lifecycleRank(b.lifecycleState))
        : !noPriority && (sortBy === 'priority' || profile.orderByPriority) ? sortByPriority(requirements, prioritizationMethod)
          : requirements;
  const qualityOf = (requirement: WorkspaceRequirement) =>
    analyzeRequirementQuality(requirement.statement, requirement.acceptanceCriterion ?? '', writingSyntax).map(qualityHintShortLabel);
  const filtered = ordered.filter((requirement) =>
    matchesRequirementFilters({
      ...requirement,
      missingCount: missingOf(requirement).length,
      currentPriorityValue: currentPriorityData(requirement, prioritizationMethod)?.value ?? null,
    }, {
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

  // Priorities saved with a previous method are kept but no longer count; list them so they can be redone.
  const staleMethods = [...new Set(
    requirements.map((r) => stalePriorityLabel(r, prioritizationMethod)?.split(':')[0]).filter((m): m is string => Boolean(m)),
  )];
  const staleCount = noPriority ? 0 : requirements.filter((r) => stalePriorityLabel(r, prioritizationMethod)).length;

  function showUnprioritized() {
    resetFilters();
    setPriorityFilter('none');
    setView('cards');
  }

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

      {staleCount > 0 && (
        <div className="reprioritize-notice" role="status">
          <p>
            <strong>{staleCount} {staleCount === 1 ? 'requisito tiene' : 'requisitos tienen'} prioridad con {staleMethods.join(' y ')}</strong>, el método anterior.
            Esa prioridad ya no cuenta: vuelve a priorizar con {getPrioritizationMeta(prioritizationMethod).shortLabel}.
          </p>
          {priorityFilter === 'none'
            ? <span className="muted">Mostrando solo los requisitos sin priorizar.</span>
            : <button type="button" className="secondary-button compact-button" onClick={showUnprioritized}>Ver los que faltan por priorizar</button>}
        </div>
      )}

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
            {profile.boardView && (
              <button
                type="button"
                className={`view-toggle-btn${view === 'board' ? ' is-active' : ''}`}
                aria-pressed={view === 'board'}
                onClick={() => setView('board')}
              >
                <KanbanIcon size={15} />
                <span>Tablero</span>
              </button>
            )}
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
                <span>Ordenar por</span>
                <select aria-label="Ordenar requisitos" value={sortBy} onChange={(event) => setSortBy(event.target.value as typeof sortBy)}>
                  <option value="method">{profile.orderByPriority && !noPriority ? `Orden de ${profile.name} (prioridad)` : 'Orden de creación'}</option>
                  {!noPriority && !profile.orderByPriority && <option value="priority">Prioridad</option>}
                  <option value="code">Código (REQ)</option>
                  <option value="state">Estado del ciclo de vida</option>
                </select>
              </label>
              <label className="filter-field">
                <span>Estado</span>
                <select
                  aria-label="Filtrar por estado"
                  className={statusFilter !== 'all' ? 'is-filtered' : ''}
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value as RequirementStatusFilter)}
                >
                  <option value="all">Todos</option>
                  <option value="incomplete">Con datos pendientes</option>
                  <option value="complete">Listos</option>
                  <option value="pending_review">Criterio por revisar</option>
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
      ) : view === 'board' ? (
        <div className="kanban-board" role="list" aria-label="Tablero Kanban por estado del ciclo de vida">
          {LIFECYCLE_STATE_OPTIONS.map((column, columnIndex) => {
            const items = filtered.filter((r) => (r.lifecycleState || 'draft') === column.id);
            const nextState = LIFECYCLE_STATE_OPTIONS[columnIndex + 1];
            return (
              <section key={column.id} className="kanban-column" role="listitem" aria-labelledby={`kanban-${column.id}`}>
                <h3 id={`kanban-${column.id}`} className="kanban-column-title">
                  <span className={`lifecycle-badge lifecycle-${column.id}`}>{column.label}</span>
                  <span className="count-pill">{items.length}</span>
                </h3>
                <ul className="kanban-cards">
                  {items.map((requirement) => {
                    const missing = missingOf(requirement);
                    const flex = formatFlexiblePriority(prioritizationMethod, requirement.priorityData, requirement.priority, requirement.priorityRationale);
                    return (
                      <li key={requirement.id} className="kanban-card">
                        <div className="kanban-card-head">
                          <a href={`#requirement-${requirement.id}`} className="req-id-badge" onClick={() => setView('cards')}>
                            {displayRequirementId(requirement.codeNumber)}
                          </a>
                          {!noPriority && <span className="priority-badge">{flex ? flex.short : 'Sin priorizar'}</span>}
                        </div>
                        <p>{requirement.statement}</p>
                        {missing.length > 0 && <span className="requirement-status incomplete">{missingLabel(missing)}</span>}
                        {nextState && (
                          <MoveLifecycleButton
                            projectId={projectId}
                            requirementId={requirement.id}
                            target={nextState.id}
                            label={nextState.label}
                            blocked={missing.length > 0}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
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
                <th scope="col">Estado</th>
                <th scope="col">Pendiente</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((requirement) => {
                const missing = missingOf(requirement);
                const kind = (requirement.kind || 'functional') as RequirementKind;
                const flex = formatFlexiblePriority(prioritizationMethod, requirement.priorityData, requirement.priority, requirement.priorityRationale);
                const pending = [
                  ...missing,
                  ...(requirement.criterionReviewState === 'pending' ? ['revisar criterio'] : []),
                  ...qualityOf(requirement).map((label) => label.toLowerCase()),
                ];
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
                        : <span className="muted">—</span>}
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
                        <span className="requirement-priority" data-priority={flex?.tone ?? 'none'}>
                          <span className="priority-badge" title={flex?.label ?? 'Sin priorizar'}>
                            {flex ? flex.short : 'Sin priorizar'}
                          </span>
                        </span>
                      </td>
                    )}
                    <td>
                      <span className={`lifecycle-badge lifecycle-${requirement.lifecycleState || 'draft'}`}>
                        {lifecycleStateLabel(requirement.lifecycleState)}
                      </span>
                    </td>
                    <td>
                      {pending.length
                        ? <span className="rtm-missing">{pending.join(', ')}</span>
                        : <span className="requirement-status">Listo</span>}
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
            const missing = missingOf(requirement);
            const lifecycle = requirement.lifecycleState || 'draft';
            const kind = (requirement.kind || 'functional') as RequirementKind;
            const stalePriority = stalePriorityLabel(requirement, prioritizationMethod);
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
                    <span className={`lifecycle-badge lifecycle-${lifecycle}`}>{lifecycleStateLabel(lifecycle)}</span>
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
                  {missing.length > 0 ? (
                    <span className="requirement-status incomplete">{missingLabel(missing)}</span>
                  ) : lifecycle === 'draft' ? (
                    <span className="requirement-status">Listo para revisión</span>
                  ) : null}
                </div>
                <p className="requirement-statement">{requirement.statement}</p>
                {qualityOf(requirement).length > 0 && (
                  <p className="requirement-quality-inline">
                    <span aria-hidden="true">⚠</span> Revisa la redacción: {qualityOf(requirement).join(' · ')}
                  </p>
                )}
                {!noPriority && (
                  <p className="requirement-priority" data-priority={flexPriority?.tone ?? 'none'}>
                    <strong>Prioridad:</strong>{' '}
                    <span className="priority-badge">{flexPriority ? flexPriority.label : 'Sin priorizar'}</span>
                    {stalePriority && <span className="muted"> · Prioridad anterior ({stalePriority}). Vuelve a priorizar con el método actual.</span>}
                  </p>
                )}
                {!noPriority && flexPriority?.rationale && (
                  <p className="priority-rationale"><strong>Justificación:</strong> {flexPriority.rationale}</p>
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
                      : <span className="muted">{profile.readiness.source ? 'Falta una fuente de este proyecto' : 'Sin fuente (opcional)'}</span>}</dd>
                  </div>
                  <div>
                    <dt>{profile.criterionLabel}</dt>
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
                  <RequirementEditDrawer
                    projectId={projectId}
                    requirementCode={displayRequirementId(requirement.codeNumber)}
                    sources={sources}
                    requirement={requirement}
                    writingSyntax={writingSyntax}
                    showNfrCategory={showNfrCategory}
                  />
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

function MoveLifecycleButton({
  projectId,
  requirementId,
  target,
  label,
  blocked,
}: {
  readonly projectId: string;
  readonly requirementId: number;
  readonly target: RequirementLifecycleState;
  readonly label: string;
  readonly blocked: boolean;
}) {
  const router = useRouter();
  const { pending, error, errorRef, mutate } = useFormMutation();
  return (
    <>
      <button
        type="button"
        className="secondary-button compact-button kanban-move"
        disabled={pending || blocked}
        title={blocked ? 'Completa los datos pendientes antes de avanzar' : undefined}
        onClick={() => mutate({
          url: `/api/projects/${projectId}/requirements/${requirementId}/governance`,
          method: 'PUT',
          body: { lifecycleState: target },
          fallbackError: 'No se pudo mover la tarjeta.',
          onSuccess: () => router.refresh(),
        })}
      >
        Mover a {label} →
      </button>
      <FormError error={error} errorRef={errorRef} />
    </>
  );
}
