'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { matchesProjectName } from '../features/discovery/project-search.ts';
import { getDomainPreset, getPrioritizationMeta } from '../features/discovery/templates.ts';
import { ExampleProjectButton } from './projects/example-project-button.tsx';
import { ConfirmDeleteButton } from './ui/confirm-delete-button.tsx';
import { EmptyState } from './ui/empty-state.tsx';
import { FileTextIcon, ListChecksIcon } from './ui/icons.tsx';

interface ProjectListItem {
  readonly id: string;
  readonly name: string;
  readonly domain?: string;
  readonly prioritizationMethod?: string;
  readonly createdAtLabel: string;
  readonly openQuestionCount: number;
  readonly requirementCount: number;
  readonly readyRequirementCount: number;
}

export function ProjectList({ projects }: { readonly projects: readonly ProjectListItem[] }) {
  const [query, setQuery] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const indexedProjects = projects.map((project, index) => ({ project, index }));
  const filteredProjects = indexedProjects.filter(({ project }) => matchesProjectName(project.name, query));
  const isSearching = query.trim().length > 0;
  const hasExampleProject = projects.some((project) => project.name === 'Préstamo de equipos de laboratorio');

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
                onClick={() => {
                  setQuery('');
                  searchInput.current?.focus();
                }}
                disabled={query.length === 0}
              >
                Limpiar búsqueda
              </button>
            </div>
          </div>
          {!hasExampleProject && <ExampleProjectButton />}
        </div>
      )}

      <p className="project-search-status" role="status" aria-live="polite" aria-atomic="true">
        {isSearching
          ? filteredProjects.length === 0
            ? `No hay proyectos que coincidan con «${query.trim()}».`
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
