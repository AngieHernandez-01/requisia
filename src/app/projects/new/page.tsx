import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ProjectForm } from '../../../components/projects/project-forms.tsx';
import { ProjectImportCard } from '../../../components/projects/project-import-card.tsx';
import { Breadcrumbs } from '../../../components/ui/breadcrumbs.tsx';
import { resolveActor } from '../../../features/auth/session.ts';
import { PRIVATE_PAGE_ROBOTS } from '../../../lib/seo.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Nuevo proyecto',
  robots: PRIVATE_PAGE_ROBOTS,
};

export default async function NewProjectPage() {
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') redirect('/login');
  return (
    <main className="shell new-project-shell">
      <Breadcrumbs items={[{ label: 'Tus proyectos', href: '/' }, { label: 'Nuevo proyecto' }]} />
      <section className="intro detail-intro" aria-labelledby="page-title">
        <p className="eyebrow">LEVANTAMIENTO</p>
        <h1 id="page-title" className="detail-title">Nuevo proyecto</h1>
        <p className="lead">Empieza con un nombre. Puedes completar lo demás después.</p>
      </section>
      <section className="new-project-form" aria-label="Crear proyecto">
        <ProjectForm />
      </section>
      <ProjectImportCard />
    </main>
  );
}
