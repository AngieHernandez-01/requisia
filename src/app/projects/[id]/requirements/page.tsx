import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { PRIVATE_PAGE_ROBOTS } from '../../../../lib/seo.ts';
import { ProjectGovernancePanel } from '../../../../components/projects/project-governance-panel.tsx';
import { RequirementForm } from '../../../../components/requirements/requirement-forms.tsx';
import { RequirementsWorkspace } from '../../../../components/requirements/requirements-workspace.tsx';
import { Breadcrumbs } from '../../../../components/ui/breadcrumbs.tsx';
import { MethodologyProcess } from '../../../../components/ui/methodology-process.tsx';
import { NextStepBar } from '../../../../components/ui/next-step-bar.tsx';
import { ProgressBar } from '../../../../components/ui/progress-bar.tsx';
import { ProjectTabs } from '../../../../components/ui/project-tabs.tsx';
import { resolveActor } from '../../../../features/auth/session.ts';
import { listProjectAttachments, listProjectQuestions, listProjectRequirements, listProjectSources, readProject } from '../../../../features/discovery/repository.ts';
import { buildProcessSignals, getMethodologyProfile, methodologyProcess, readinessSummary, requirementMissing } from '../../../../features/discovery/methodology.ts';
import { hasCurrentPriority } from '../../../../features/discovery/templates.ts';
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

  const readiness = { methodology: project.methodology, prioritizationMethod: project.prioritizationMethod, enabledTools: project.enabledTools };
  const profile = getMethodologyProfile(project.methodology);
  const readyCount = requirements.filter((req) => requirementMissing(req, readiness).length === 0).length;
  const notReadyCount = requirements.length - readyCount;
  const noPriority = project.prioritizationMethod === 'none';
  const unprioritizedCount = requirements.filter((req) => !hasCurrentPriority(req, project.prioritizationMethod)).length;
  const pendingReviewCount = requirements.filter((req) => req.criterionReviewState === 'pending').length;
  const process = methodologyProcess(project.methodology, buildProcessSignals({
    context: readiness,
    requirements,
    governance: project.governance,
    constraints: project.constraints?.length ?? 0,
    sources: sources.length,
    resolvedQuestions: questions.filter((q) => q.status === 'resolved').length,
    attachments: attachments.length,
  }));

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
            <h1 id="page-title" className="detail-title">{project.methodology === 'scrum' ? 'Product Backlog' : 'Requisitos'}</h1>
            <p className="lead">Cada requisito muestra su estado y lo que le falta. Con {profile.name}, un requisito está listo {readinessSummary(readiness)}.</p>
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
            <dt>Con datos pendientes</dt>
            <dd className={notReadyCount > 0 ? 'kpi-warning' : ''}>{notReadyCount}</dd>
          </div>
          {!noPriority && (
            <div className="kpi-card">
              <dt>Sin priorizar</dt>
              <dd>{unprioritizedCount}</dd>
            </div>
          )}
          <div className="kpi-card">
            <dt>Criterio por revisar</dt>
            <dd className={pendingReviewCount > 0 ? 'kpi-error' : ''}>{pendingReviewCount}</dd>
          </div>
        </dl>
        {requirements.length > 0 && (
          <ProgressBar
            label={`Requisitos listos ${readinessSummary(readiness)}`}
            value={readyCount}
            total={requirements.length}
            detail={`${readyCount} de ${requirements.length} listos`}
          />
        )}
        <MethodologyProcess name={profile.name} steps={process.steps} />
        <NextStepBar
          stageLabel="Siguiente paso recomendado"
          summary={
            requirements.length === 0
              ? 'Crea tu primer requisito abajo para comenzar a estructurar el documento entregable.'
              : process.next
                ? `${process.next.label}: ${process.next.hint}`
                : `${readyCount} de ${requirements.length} requisitos listos. Revisa la trazabilidad y genera el entregable final.`
          }
          actionLabel="Revisar y Exportar SRS"
          href={`/projects/${id}/requirements/export`}
          action={process.next?.governanceTab ? (
            <ProjectGovernancePanel
              projectId={project.id}
              governance={project.governance}
              methodology={project.methodology}
              trigger={{ label: `Definir ${process.next.label}`, tab: process.next.governanceTab, primary: true }}
            />
          ) : undefined}
        />
      </section>

      <RequirementsWorkspace
        projectId={id}
        requirements={requirements}
        sources={sources}
        questions={questions}
        attachments={attachments}
        objectives={project.governance.objectives ?? []}
        methodology={project.methodology}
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
