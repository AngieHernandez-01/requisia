import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { PRIVATE_PAGE_ROBOTS } from '../../../../lib/seo.ts';
import { RequirementForm } from '../../../../components/requirements/requirement-forms.tsx';
import { RequirementsWorkspace } from '../../../../components/requirements/requirements-workspace.tsx';
import { Breadcrumbs } from '../../../../components/ui/breadcrumbs.tsx';
import { NextStepBar } from '../../../../components/ui/next-step-bar.tsx';
import { ProgressBar } from '../../../../components/ui/progress-bar.tsx';
import { ProjectTabs } from '../../../../components/ui/project-tabs.tsx';
import { resolveActor } from '../../../../features/auth/session.ts';
import { listProjectAttachments, listProjectQuestions, listProjectRequirements, listProjectSources, readProject } from '../../../../features/discovery/repository.ts';
import { projectIdFromRoute } from '../../../../features/discovery/web.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Requisitos y trazabilidad',
  robots: PRIVATE_PAGE_ROBOTS,
};

export default async function RequirementsPage({ params }: { params: Promise<{ id?: string }> }) {
  let id: string;
  try { id = projectIdFromRoute((await params).id); } catch { notFound(); }
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') redirect('/login');
  const project = await readProject(id, actor.userId);
  if (!project) notFound();
  const [sources, requirements, questions, attachments] = await Promise.all([
    listProjectSources(id),
    listProjectRequirements(id),
    listProjectQuestions(id),
    listProjectAttachments(id),
  ]);

  const incompleteCount = requirements.filter((req) => !req.sourceId || !req.acceptanceCriterion).length;
  const unprioritizedCount = requirements.filter((req) => !req.priority && !req.priorityData).length;
  const pendingReviewCount = requirements.filter((req) => req.criterionReviewState === 'pending').length;
  const noPriority = project.prioritizationMethod === 'none';
  const readyCount = requirements.filter((req) => Boolean(req.sourceId && req.acceptanceCriterion && (noPriority || req.priority || req.priorityData))).length;

  return (
    <main className="shell detail-shell requirements-shell">
      <Breadcrumbs
        items={[
          { label: 'Todos los proyectos', href: '/#projects' },
          { label: project.name, href: `/projects/${id}` },
          { label: 'Requisitos' },
        ]}
      />
      <section className="intro detail-intro" aria-labelledby="page-title">
        <div className="detail-intro-header">
          <div>
            <p className="eyebrow">REQUISITOS · {project.name}</p>
            <h1 id="page-title" className="detail-title">Borradores de requisitos</h1>
            <p className="lead">Convierte evidencia en requisitos editables. Los campos faltantes quedan señalados; un borrador no representa aprobación.</p>
          </div>
          <div className="detail-intro-actions">
            <ProjectTabs projectId={id} active="requirements" />
            <Link href="#new-requirement" className="primary-button create-link">Nuevo requisito</Link>
          </div>
        </div>
        <dl className="kpi-strip" aria-label="Resumen de requisitos">
          <div className="kpi-card">
            <dt>Total requisitos</dt>
            <dd>{requirements.length}</dd>
          </div>
          <div className="kpi-card">
            <dt>Incompletos</dt>
            <dd className={incompleteCount > 0 ? 'kpi-warning' : ''}>{incompleteCount}</dd>
          </div>
          {!noPriority && (
            <div className="kpi-card">
              <dt>Sin priorizar</dt>
              <dd>{unprioritizedCount}</dd>
            </div>
          )}
          <div className="kpi-card">
            <dt>Revisión pendiente</dt>
            <dd className={pendingReviewCount > 0 ? 'kpi-error' : ''}>{pendingReviewCount}</dd>
          </div>
        </dl>
        {requirements.length > 0 && (
          <ProgressBar
            label={noPriority ? 'Madurez de requisitos (con fuente y criterio)' : 'Madurez de requisitos (con fuente, criterio y prioridad)'}
            value={readyCount}
            total={requirements.length}
            detail={`${readyCount} de ${requirements.length} listos`}
          />
        )}
        <NextStepBar
          stageLabel="Siguiente paso recomendado"
          summary={
            requirements.length === 0
              ? 'Crea tu primer requisito abajo para comenzar a estructurar el documento entregable.'
              : `${readyCount} de ${requirements.length} requisitos completos${noPriority ? '' : ' y priorizados'}. Revisa la trazabilidad y genera el entregable final.`
          }
          actionLabel="Revisar y Exportar SRS"
          href={`/projects/${id}/requirements/export`}
        />
      </section>

      <RequirementsWorkspace
        projectId={id}
        requirements={requirements}
        sources={sources}
        questions={questions}
        attachments={attachments}
        objectives={project.governance.objectives ?? []}
        prioritizationMethod={project.prioritizationMethod}
        enabledTools={project.enabledTools}
        customPrioritization={project.customPrioritization}
        writingSyntax={project.writingSyntax}
      />

      <section id="new-requirement" className="panel new-requirement-panel" aria-labelledby="new-requirement-heading">
        <h2 id="new-requirement-heading">Nuevo requisito</h2>
        <RequirementForm projectId={id} sources={sources} writingSyntax={project.writingSyntax} showNfrCategory={project.enabledTools.nfrIso25010} />
      </section>
    </main>
  );
}
