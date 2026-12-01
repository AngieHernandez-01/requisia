'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { matchesProjectName } from '../features/discovery/project-search.ts';

interface ProjectListItem {
  readonly id: string;
  readonly name: string;
  readonly createdAtLabel: string;
  readonly openQuestionCount: number;
}

export function ProjectList({ projects }: { readonly projects: readonly ProjectListItem[] }) {
  const [query, setQuery] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const indexedProjects = projects.map((project, index) => ({ project, index }));
  const filteredProjects = indexedProjects.filter(({ project }) => matchesProjectName(project.name, query));
  const isSearching = query.trim().length > 0;

  return (
    <section id="projects" className="projects-section" aria-label="Lista de proyectos">
      {projects.length > 0 && (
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
              autoComplete="off"
            />
            <button
              type="button"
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
      )}

      <p className="project-search-status" role="status" aria-live="polite" aria-atomic="true">
        {isSearching
          ? filteredProjects.length === 0
            ? `No hay proyectos que coincidan con «${query.trim()}».`
            : `${filteredProjects.length} ${filteredProjects.length === 1 ? 'proyecto encontrado' : 'proyectos encontrados'}.`
          : ''}
      </p>

      <div className="project-list-heading" aria-hidden="true">
        <span>PROYECTO</span>
        <span>PREGUNTAS ABIERTAS</span>
      </div>
      <div id="project-list-results">
        {projects.length === 0 ? (
          <div className="empty-state">
            <h2>Aún no hay proyectos</h2>
            <p>Los proyectos que guardes aparecerán aquí.</p>
          </div>
        ) : filteredProjects.length > 0 ? (
          <ul className="project-list">
            {filteredProjects.map(({ project, index }) => (
              <li key={project.id}>
                <Link className="project-row" href={`/projects/${project.id}`}>
                  <span className="project-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <span className="project-info">
                    <strong>{project.name}</strong>
                    <small>Creado el {project.createdAtLabel}</small>
                  </span>
                  <span className="project-question-count" aria-label={`${project.openQuestionCount} ${project.openQuestionCount === 1 ? 'pregunta abierta' : 'preguntas abiertas'}`}>
                    {project.openQuestionCount} {project.openQuestionCount === 1 ? 'abierta' : 'abiertas'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state" role="group" aria-label="Sin resultados de búsqueda">
            <h2>No hay resultados</h2>
            <p>Prueba con otro nombre o limpia la búsqueda para ver todos los proyectos.</p>
          </div>
        )}
      </div>
    </section>
  );
}
