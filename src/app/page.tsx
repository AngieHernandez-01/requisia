import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ProjectList } from '../components/project-list.tsx';
import { resolveActor } from '../features/auth/session.ts';
import { listProjectSummaries } from '../features/discovery/repository.ts';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') redirect('/login');
  const projects = await listProjectSummaries(actor.userId);
  const projectItems = projects.map((project) => ({
    ...project,
    createdAtLabel: project.createdAt.toLocaleDateString('es', { month: 'short', day: 'numeric', year: 'numeric' }),
  }));

  return (
    <main className="shell">
      <section className="intro home-intro" aria-labelledby="page-title">
        <div>
          <p className="eyebrow">ESPACIO DE REQUISITOS</p>
          <h1 id="page-title" className="page-title">Tus proyectos</h1>
        </div>
        <Link className="primary-button create-link" href="/projects/new">Nuevo proyecto</Link>
      </section>

      <ProjectList projects={projectItems} />
    </main>
  );
}
