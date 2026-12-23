import Link from 'next/link';
import { LandingPage } from '../components/landing/landing-page.tsx';
import { ProjectList } from '../components/project-list.tsx';
import { resolveActor } from '../features/auth/session.ts';
import { listProjectSummaries } from '../features/discovery/repository.ts';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  readonly searchParams?: Promise<{ view?: string }>;
}) {
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') {
    return <LandingPage />;
  }
  const params = searchParams ? await searchParams : undefined;
  if (!actor.user && params?.view === 'landing') {
    return <LandingPage />;
  }
  const projects = await listProjectSummaries(actor.userId);
  const projectItems = projects.map((project) => ({
    ...project,
    archived: project.archivedAt !== null,
    createdAtLabel: project.createdAt.toLocaleDateString('es', { month: 'short', day: 'numeric', year: 'numeric' }),
  }));

  return (
    <main className="shell home-shell">
      <section className="intro home-intro" aria-labelledby="page-title">
        <div>
          <p className="eyebrow">ESPACIO DE REQUISITOS</p>
          <h1 id="page-title" className="page-title">Tus proyectos</h1>
        </div>
      </section>

      <ProjectList projects={projectItems} />

      <Link
        className="fab-new-project"
        href="/projects/new"
        aria-label="Nuevo proyecto"
        title="Nuevo proyecto"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        <span className="fab-label">Nuevo proyecto</span>
      </Link>
    </main>
  );
}
