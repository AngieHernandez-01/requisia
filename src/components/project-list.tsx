'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { matchesProjectName } from '../features/discovery/project-search.ts';
import {
  DOMAIN_PRESETS,
  getDomainPreset,
  getPrioritizationMeta,
  METHODOLOGY_OPTIONS,
  PRIORITIZATION_METHODS,
} from '../features/discovery/templates.ts';
import { ExampleProjectButton } from './projects/example-project-button.tsx';
import { ConfirmDeleteButton } from './ui/confirm-delete-button.tsx';
import { EmptyState } from './ui/empty-state.tsx';
import { FileTextIcon, ListChecksIcon } from './ui/icons.tsx';

interface ProjectListItem {
  readonly id: string;
  readonly name: string;
  readonly domain?: string;
  readonly methodology?: string;
  readonly exportStandard?: string;
  readonly prioritizationMethod?: string;
  readonly createdAtLabel: string;
  readonly openQuestionCount: number;
  readonly requirementCount: number;
  readonly readyRequirementCount: number;
}

type ProjectProgressFilter = 'all' | 'with_open_questions' | 'no_requirements' | 'has_ready';

export function ProjectList({ projects }: { readonly projects: readonly ProjectListItem[] }) {
  const [query, setQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('all');
  const [methodologyFilter, setMethodologyFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [progressFilter, setProgressFilter] = useState<ProjectProgressFilter>('all');
  const searchInput = useRef<HTMLInputElement>(null);

  const indexedProjects = projects.map((project, index) => ({ project, index }));
  const filteredProjects = indexedProjects.filter(({ project }) => {
    if (!matchesProjectName(project.name, query)) return false;
    if (domainFilter !== 'all' && (project.domain || 'software') !== domainFilter) return false;
    if (methodologyFilter !== 'all' && (project.methodology || 'hybrid') !== methodologyFilter) return false;
    if (priorityFilter !== 'all' && (project.prioritizationMethod || 'moscow') !== priorityFilter) return false;
    if (progressFilter === 'with_open_questions' && project.openQuestionCount === 0) return false;
    if (progressFilter === 'no_requirements' && project.requirementCount > 0) return false;
    if (progressFilter === 'has_ready' && project.readyRequirementCount === 0) return false;
    return true;
  });

  const hasFilters =
    domainFilter !== 'all' ||
    methodologyFilter !== 'all' ||
    priorityFilter !== 'all' ||
    progressFilter !== 'all';
  const isSearching = query.trim().length > 0 || hasFilters;
  const hasExampleProject = projects.some((project) => project.name === 'Préstamo de equipos de laboratorio');

  function clearAll() {
    setQuery('');
    setDomainFilter('all');
    setMethodologyFilter('all');
    setPriorityFilter('all');
    setProgressFilter('all');
    searchInput.current?.focus();
  }

  return (
    <section id="projects" className="projects-section" aria-label="Lista de proyectos">
      {projects.length > 0 && (
        <div className="project-toolbar">
          <div className="project-search">
            <label htmlFor="project-search-input">Buscar por nombre</label>
            <div className="project-search-controls">
              <input
                ref={searchInput}
                id="project-search-input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-controls="project-list-results"
                placeholder="Filtrar proyectos…"
                autoComplete="off"
              />
              <button
                type="button"
                className="secondary-button"
                onClick={clearAll}
                disabled={query.length === 0 && !hasFilters}
              >
                Limpiar búsqueda
              </button>
            </div>
            <div className="project-filters-row" role="group" aria-label="Filtrar proyectos">
              <select
                aria-label="Filtrar por ámbito"
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
              >
                <option value="all">Ámbito: todos</option>
                {DOMAIN_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>{preset.label.split(' / ')[0]}</option>
                ))}
              </select>
              <select
                aria-label="Filtrar por metodología"
                value={methodologyFilter}
                onChange={(e) => setMethodologyFilter(e.target.value)}
              >
                <option value="all">Metodología: todas</option>
                {METHODOLOGY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>{opt.label.split(' (')[0]}</option>
                ))}
              </select>
              <select
                aria-label="Filtrar por priorización"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="all">Priorización: todas</option>
                {PRIORITIZATION_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>{m.shortLabel}</option>
                ))}
              </select>
              <select
                aria-label="Filtrar por avance"
                value={progressFilter}
                onChange={(e) => setProgressFilter(e.target.value as ProjectProgressFilter)}
              >
                <option value="all">Avance: todos</option>
                <option value="with_open_questions">Con preguntas abiertas</option>
                <option value="has_ready">Con requisitos listos</option>
                <option value="no_requirements">Sin requisitos aún</option>
              </select>
            </div>
          </div>
          {!hasExampleProject && <ExampleProjectButton />}
        </div>
      )}

      <p className="project-search-status" role="status" aria-live="polite" aria-atomic="true">
        {isSearching
          ? filteredProjects.length === 0
            ? query.trim()
              ? `No hay proyectos que coincidan con «${query.trim()}».`
              : 'No hay proyectos que coincidan con los filtros activos.'
            : `${filteredProjects.length} ${filteredProjects.length === 1 ? 'proyecto encontrado' : 'proyectos encontrados'}.`
          : ''}
      </p>

      <div className="projects-card">
        {projects.length > 0 && (
          <div className="project-list-heading" aria-hidden="true">
            <span>PROYECTO Y AVANCE</span>
            <span>PREGUNTAS · ACCIONES</span>
          </div>
        )}
        <div id="project-list-results">
          {projects.length === 0 ? (
            <EmptyState
              title="Aún no hay proyectos"
              description="Los proyectos que guardes aparecerán aquí."
            >
              <ExampleProjectButton />
              <ol className="workflow-steps" aria-label="Flujo de trabajo en Requisia">
                <li><span>1</span> Define problema y contexto</li>
                <li><span>2</span> Registra fuentes, notas y preguntas</li>
                <li><span>3</span> Redacta y prioriza con MoSCoW</li>
                <li><span>4</span> Exporta tu especificación en PDF</li>
              </ol>
            </EmptyState>
          ) : filteredProjects.length > 0 ? (
            <ul className="project-list">
              {filteredProjects.map(({ project, index }) => {
                const maturity = project.requirementCount > 0
                  ? Math.round((project.readyRequirementCount / project.requirementCount) * 100)
                  : 0;
                const domainShort = getDomainPreset(project.domain).label.split(' / ')[0];
                const priorityShort = getPrioritizationMeta(project.prioritizationMethod).shortLabel;
                return (
                  <li key={project.id} className="project-item-row">
                    <Link className="project-row" href={`/projects/${project.id}`}>
                      <span className="project-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                      <span className="project-info">
                        <strong>{project.name}</strong>
                        <small>
                          {domainShort} · {priorityShort} · {project.createdAtLabel} · {project.requirementCount} {project.requirementCount === 1 ? 'requisito' : 'requisitos'}
                          {project.requirementCount > 0 ? ` · ${maturity}% listos` : ''}
                        </small>
                        {project.requirementCount > 0 && (
                          <span className="mini-progress-track" aria-hidden="true">
                            <span className="mini-progress-fill" style={{ width: `${maturity}%` }} />
                          </span>
                        )}
                      </span>
                      <span
                        className={`project-question-count${project.openQuestionCount > 0 ? ' has-open' : ''}`}
                        aria-label={`${project.openQuestionCount} ${project.openQuestionCount === 1 ? 'pregunta abierta' : 'preguntas abiertas'}`}
                      >
                        {project.openQuestionCount} {project.openQuestionCount === 1 ? 'abierta' : 'abiertas'}
                      </span>
                    </Link>
                    <div className="project-quick-actions" aria-label={`Acciones rápidas para ${project.name}`}>
                      <Link
                        href={`/projects/${project.id}/requirements`}
                        className="quick-action-link"
                        title="Ir a requisitos"
                      >
                        <ListChecksIcon size={14} />
                        <span>Requisitos</span>
                      </Link>
                      <Link
                        href={`/projects/${project.id}/requirements/export`}
                        className="quick-action-link"
                        title="Exportar especificación SRS"
                      >
                        <FileTextIcon size={14} />
                        <span>Exportar</span>
                      </Link>
                      <ConfirmDeleteButton
                        url={`/api/projects/${project.id}`}
                        label="Eliminar"
                        confirmLabel="Confirmar"
                        toastMessage="Proyecto eliminado."
                        fallbackError="No se pudo eliminar el proyecto."
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              title="No hay resultados"
              description="Prueba con otro nombre o limpia la búsqueda para ver todos los proyectos."
              role="group"
              ariaLabel="Sin resultados de búsqueda"
            />
          )}
        </div>
      </div>
    </section>
  );
}
