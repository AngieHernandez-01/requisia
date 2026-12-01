import Link from 'next/link';

export type ProjectTabKey = 'discovery' | 'requirements' | 'export';

export function ProjectTabs({
  projectId,
  active,
}: {
  readonly projectId: string;
  readonly active: ProjectTabKey;
}) {
  return (
    <nav className="project-tabs" aria-label="Vistas del proyecto">
      <Link
        href={`/projects/${projectId}`}
        className={`project-tab${active === 'discovery' ? ' is-active' : ''}`}
        aria-current={active === 'discovery' ? 'page' : undefined}
      >
        Levantamiento
      </Link>
      <Link
        href={`/projects/${projectId}/requirements`}
        className={`project-tab${active === 'requirements' ? ' is-active' : ''}`}
        aria-current={active === 'requirements' ? 'page' : undefined}
      >
        Ver requisitos del proyecto
      </Link>
      <Link
        href={`/projects/${projectId}/requirements/export`}
        className={`project-tab${active === 'export' ? ' is-active' : ''}`}
        aria-current={active === 'export' ? 'page' : undefined}
      >
        Exportar PDF
      </Link>
    </nav>
  );
}
