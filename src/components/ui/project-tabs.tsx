import Link from 'next/link';
import { CompassIcon, FileTextIcon, ListChecksIcon } from './icons.tsx';

export type ProjectTabKey = 'discovery' | 'requirements' | 'export';

export function ProjectTabs({
  projectId,
  active,
}: {
  readonly projectId: string;
  readonly active: ProjectTabKey;
}) {
  return (
    <nav className="project-tabs project-stepper" aria-label="Etapas del proyecto">
      <Link
        href={`/projects/${projectId}`}
        className={`project-tab${active === 'discovery' ? ' is-active' : ' is-done'}`}
        aria-current={active === 'discovery' ? 'page' : undefined}
      >
        <span className="step-num" aria-hidden="true">1</span>
        <CompassIcon size={15} />
        <span>Levantamiento</span>
      </Link>
      <Link
        href={`/projects/${projectId}/requirements`}
        className={`project-tab${active === 'requirements' ? ' is-active' : active === 'export' ? ' is-done' : ''}`}
        aria-label="Ver requisitos del proyecto"
        aria-current={active === 'requirements' ? 'page' : undefined}
      >
        <span className="step-num" aria-hidden="true">2</span>
        <ListChecksIcon size={15} />
        <span>Requisitos</span>
      </Link>
      <Link
        href={`/projects/${projectId}/requirements/export`}
        className={`project-tab${active === 'export' ? ' is-active' : ''}`}
        aria-current={active === 'export' ? 'page' : undefined}
      >
        <span className="step-num" aria-hidden="true">3</span>
        <FileTextIcon size={15} />
        <span>Exportar PDF</span>
      </Link>
    </nav>
  );
}
