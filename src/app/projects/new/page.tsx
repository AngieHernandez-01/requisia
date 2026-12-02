import { ProjectForm } from '../../../components/projects/project-forms.tsx';
import { Breadcrumbs } from '../../../components/ui/breadcrumbs.tsx';

export default function NewProjectPage() {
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
    </main>
  );
}
