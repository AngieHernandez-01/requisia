import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { PRIVATE_PAGE_ROBOTS } from '../../../lib/seo.ts';
import { ProjectNoteEditForm, ProjectNoteForm, ProjectSourceEditForm, ProjectSourceForm } from '../../../components/evidence/evidence-forms.tsx';
import { ProjectAttachmentsPanel } from '../../../components/projects/project-attachments-panel.tsx';
import { ProjectArchiveButton, ProjectContextForm, ProjectRenameForm } from '../../../components/projects/project-forms.tsx';
import { ProjectGlossarySection } from '../../../components/projects/project-glossary-section.tsx';
import { ProjectGovernancePanel } from '../../../components/projects/project-governance-panel.tsx';
import { ProjectTemplateSettingsDrawer } from '../../../components/projects/project-template-fields.tsx';
import { QuestionEditForm, QuestionForm, QuestionResolutionForm, ReopenQuestionButton } from '../../../components/questions/question-forms.tsx';
import { ConvertToRequirementButton } from '../../../components/requirements/convert-to-requirement-button.tsx';
import { ConfirmDeleteButton } from '../../../components/ui/confirm-delete-button.tsx';
import { Breadcrumbs } from '../../../components/ui/breadcrumbs.tsx';
import { DisclosureSection } from '../../../components/ui/disclosure-section.tsx';
import { MethodologyProcess } from '../../../components/ui/methodology-process.tsx';
import { NextStepBar } from '../../../components/ui/next-step-bar.tsx';
import { ProjectTabs } from '../../../components/ui/project-tabs.tsx';
import { ProgressBar } from '../../../components/ui/progress-bar.tsx';
import { resolveActor } from '../../../features/auth/session.ts';
import { STAKEHOLDER_LEVEL_LABELS } from '../../../features/discovery/governance.ts';
import { buildProcessSignals, getMethodologyProfile, methodologyProcess } from '../../../features/discovery/methodology.ts';
import { listProjectAttachments, listProjectNotes, listProjectRequirements, listProjectSources, readProject } from '../../../features/discovery/repository.ts';
import { getDomainPreset, getPrioritizationMeta } from '../../../features/discovery/templates.ts';
import { projectIdFromRoute } from '../../../features/discovery/web.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Proyecto y levantamiento',
  robots: PRIVATE_PAGE_ROBOTS,
};

export default async function ProjectPage({ params }: { params: Promise<{ id?: string }> }) {
  let id: string;
  try {
    id = projectIdFromRoute((await params).id);
  } catch {
    notFound();
  }
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') redirect('/login');
  const project = await readProject(id, actor.userId);
  if (!project) notFound();
  const sources = await listProjectSources(id);
  const notes = await listProjectNotes(id);
  const allAttachments = await listProjectAttachments(id);
  const projectAttachments = allAttachments.filter((att) => att.requirementId === null);
  const requirements = await listProjectRequirements(id);
  const openQuestions = project.questions.filter((question) => question.status === 'open');
  const resolvedQuestions = project.questions.filter((question) => question.status === 'resolved');
  const domainPreset = getDomainPreset(project.domain);
  const priorityMeta = getPrioritizationMeta(project.prioritizationMethod);
  const profile = getMethodologyProfile(project.methodology);
  const stakeholders = project.governance.stakeholders ?? [];
  const process = methodologyProcess(project.methodology, buildProcessSignals({
    context: { methodology: project.methodology, prioritizationMethod: project.prioritizationMethod, enabledTools: project.enabledTools },
    requirements,
    governance: project.governance,
    constraints: project.constraints?.length ?? 0,
    sources: sources.length,
    resolvedQuestions: resolvedQuestions.length,
    attachments: allAttachments.length,
  }));

  return (
    <main className="shell detail-shell">
      <Breadcrumbs items={[{ label: 'Todos los proyectos', href: '/#projects' }, { label: project.name }]} />
      <section className="intro detail-intro" aria-labelledby="page-title">
        <div className="detail-intro-header">
          <div>
            <p className="eyebrow">ETAPA 1 · LEVANTAMIENTO · {domainPreset.label.toUpperCase()}</p>
            <h1 id="page-title" className="detail-title">{project.name}</h1>
            <div className="project-template-badges">
              {project.archivedAt && <span className="badge badge-warning">ARCHIVADO</span>}
              <span className="meta-pill">Metodología: {profile.name}</span>
              <span className="meta-pill">{project.prioritizationMethod === 'none' ? 'Sin priorización' : `Priorización: ${project.customPrioritization?.name || priorityMeta.shortLabel}`}</span>
              {project.tags.map((tag) => (
                <span key={tag} className="project-tag-pill">#{tag}</span>
              ))}
              <ProjectTemplateSettingsDrawer
                projectId={project.id}
                initialConfig={{
                  domain: project.domain,
                  methodology: project.methodology,
                  exportStandard: project.exportStandard,
                  prioritizationMethod: project.prioritizationMethod,
                  customPrioritization: project.customPrioritization,
                  writingSyntax: project.writingSyntax,
                  enabledTools: project.enabledTools,
                }}
              />
            </div>
          </div>
          <ProjectTabs projectId={project.id} active="discovery" />
        </div>
        <dl className="kpi-strip" aria-label="Resumen del proyecto">
          <div className="kpi-card">
            <dt>Preguntas abiertas</dt>
            <dd className={openQuestions.length > 0 ? 'kpi-warning' : ''}>{openQuestions.length}</dd>
          </div>
          <div className="kpi-card">
            <dt>Resueltas</dt>
            <dd className={resolvedQuestions.length > 0 ? 'kpi-success' : ''}>{resolvedQuestions.length}</dd>
          </div>
          <div className="kpi-card">
            <dt>Fuentes</dt>
            <dd>{sources.length}</dd>
          </div>
          <div className="kpi-card">
            <dt>Notas</dt>
            <dd>{notes.length}</dd>
          </div>
        </dl>
        {project.questions.length > 0 && (
          <ProgressBar
            label="Resolución de preguntas"
            value={resolvedQuestions.length}
            total={project.questions.length}
            detail={`${resolvedQuestions.length} de ${project.questions.length} resueltas`}
          />
        )}
        <MethodologyProcess name={profile.name} steps={process.steps} />
        <NextStepBar
          stageLabel="Siguiente paso recomendado"
          summary={
            process.next
              ? `${process.next.label}: ${process.next.hint}`
              : openQuestions.length > 0
                ? `Tienes ${openQuestions.length} ${openQuestions.length === 1 ? 'pregunta abierta' : 'preguntas abiertas'} y ${sources.length} ${sources.length === 1 ? 'fuente' : 'fuentes'}. Cuando tengas evidencia base, pasa a redactar requisitos.`
                : 'Levantamiento al día. Ya puedes convertir esta información en requisitos trazables.'
          }
          actionLabel="Continuar a Requisitos"
          href={`/projects/${project.id}/requirements`}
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
      <div className="detail-grid">
        <section className="panel questions-panel" aria-labelledby="questions-heading">
          <div className="section-heading">
            <h2 id="questions-heading">Preguntas</h2>
            <span className="count-pill">{openQuestions.length} {openQuestions.length === 1 ? 'pregunta' : 'preguntas'}</span>
          </div>
          <section aria-labelledby="open-questions-heading">
            <h3 id="open-questions-heading" className="question-group-heading">Preguntas abiertas</h3>
            {openQuestions.length ? (
              <ul className="question-list">
                {openQuestions.map((question) => (
                  <li key={question.id} id={`question-${question.id}`}>
                    <span className="question-dot" aria-hidden="true" />
                    <div>
                      <p>{question.prompt}</p>
                      <small className="badge badge-warning">ABIERTA · SIN RESPUESTA</small>
                      <QuestionResolutionForm projectId={project.id} questionId={question.id} />
                      <div className="item-actions-row">
                        <QuestionEditForm projectId={project.id} question={question} />
                        <ConfirmDeleteButton
                          url={`/api/projects/${project.id}/questions/${question.id}`}
                          label="Eliminar"
                          confirmLabel="Confirmar"
                          toastMessage="Pregunta eliminada."
                          fallbackError="No se pudo eliminar la pregunta."
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-questions">Aún no hay preguntas abiertas.</p>
            )}
            <QuestionForm projectId={project.id} />
          </section>
          <section className="resolved-questions" aria-labelledby="resolved-questions-heading">
            <div className="section-heading">
              <h3 id="resolved-questions-heading">Preguntas resueltas</h3>
              <span className="count-pill">{resolvedQuestions.length}</span>
            </div>
            {resolvedQuestions.length ? (
              <ul className="question-list resolved-question-list">
                {resolvedQuestions.map((question) => (
                  <li key={question.id} id={`question-${question.id}`}>
                    <span className="question-dot resolved" aria-hidden="true" />
                    <div>
                      <p>{question.prompt}</p>
                      <small className="badge badge-success">RESUELTA</small>
                      <p className="question-answer">{question.answer}</p>
                      <div className="item-actions-row">
                        <ConvertToRequirementButton
                          projectId={project.id}
                          statement={question.answer}
                          questionId={question.id}
                          originLabel="la pregunta resuelta"
                        />
                        <ReopenQuestionButton projectId={project.id} questionId={question.id} />
                        <ConfirmDeleteButton
                          url={`/api/projects/${project.id}/questions/${question.id}`}
                          label="Eliminar"
                          confirmLabel="Confirmar"
                          toastMessage="Pregunta eliminada."
                          fallbackError="No se pudo eliminar la pregunta."
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="empty-questions">Aún no hay preguntas resueltas.</p>}
          </section>
        </section>
        <section className="panel context-panel" id="project-context" aria-labelledby="context-heading">
          <p className="eyebrow">CONTEXTO</p>
          <h2 id="context-heading">Lo que sabes hasta ahora</h2>
          <ProjectRenameForm projectId={project.id} name={project.name} />
          <ProjectContextForm
            projectId={project.id}
            problem={project.problem ?? null}
            showAssumptionsConstraints={project.enabledTools.assumptionsConstraints}
            assumptions={project.assumptions ?? null}
            constraints={project.constraints ?? null}
            tags={project.tags}
          />
          <details className="saved-context">
            <summary>Ver contexto del proyecto</summary>
            <div className="saved-context-content">
              <h3>Problema</h3>
              <p>{project.problem || <span className="muted">Aún no definido</span>}</p>
              <h3>Personas e interesados</h3>
              {stakeholders.length ? (
                <ul className="people-list">
                  {stakeholders.map((person) => (
                    <li key={person.id}>
                      {person.name}{person.role ? ` · ${person.role}` : ''} <span className="muted">({STAKEHOLDER_LEVEL_LABELS[person.decisionLevel]})</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="muted">Aún no definido</p>}
              <ProjectGovernancePanel
                projectId={project.id}
                governance={project.governance}
                methodology={project.methodology}
                trigger={{ label: 'Editar personas e interesados', tab: 'stakeholders' }}
              />
              {project.assumptions?.length ? (
                <>
                  <h3>Supuestos</h3>
                  <ul className="context-bullet-list">
                    {project.assumptions.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </>
              ) : null}
              {project.constraints?.length ? (
                <>
                  <h3>Restricciones</h3>
                  <ul className="context-bullet-list">
                    {project.constraints.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </>
              ) : null}
            </div>
          </details>
          <section className="sources-section" aria-labelledby="sources-heading">
            <div className="section-heading">
              <h2 id="sources-heading">Fuentes</h2>
              <span className="count-pill">{sources.length} {sources.length === 1 ? 'fuente' : 'fuentes'}</span>
            </div>
            {sources.length ? (
              <ul className="source-list">
                {sources.map((source) => (
                  <li key={source.id} id={`source-${source.id}`}>
                    <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a>
                    <small>Se abre en otra pestaña</small>
                    <div className="item-actions-row">
                      <ProjectSourceEditForm projectId={project.id} source={source} />
                      <ConfirmDeleteButton
                        url={`/api/projects/${project.id}/sources/${source.id}`}
                        label="Eliminar"
                        confirmLabel="Confirmar"
                        toastMessage="Fuente eliminada."
                        fallbackError="No se pudo eliminar la fuente."
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="empty-sources">Aún no hay fuentes guardadas.</p>}
            <ProjectSourceForm projectId={project.id} />
          </section>
          <section className="danger-zone" aria-label="Archivar o eliminar proyecto">
            <div className="item-actions-row">
              <ProjectArchiveButton projectId={project.id} archived={project.archivedAt !== null} />
              <ConfirmDeleteButton
                url={`/api/projects/${project.id}`}
                label="Eliminar este proyecto"
                confirmLabel="Sí, eliminar proyecto"
                toastMessage="Proyecto eliminado."
                fallbackError="No se pudo eliminar el proyecto."
                redirectTo="/"
              />
            </div>
          </section>
        </section>
      </div>
      <section className="panel notes-panel" aria-labelledby="notes-heading">
        <div className="section-heading">
          <h2 id="notes-heading">Notas</h2>
          <span className="count-pill">{notes.length} {notes.length === 1 ? 'nota' : 'notas'}</span>
        </div>
        {notes.length ? (
          <ul className="note-list">
            {notes.map((note) => (
              <li key={note.id}>
                <p>{note.body}</p>
                <div className="note-links">
                  {note.sourceId && <Link href={`/projects/${project.id}#source-${note.sourceId}`}>Ir a la fuente vinculada</Link>}
                  {note.questionId && <Link href={`/projects/${project.id}#question-${note.questionId}`}>Ir a la pregunta vinculada</Link>}
                </div>
                <div className="item-actions-row">
                  <ConvertToRequirementButton
                    projectId={project.id}
                    statement={note.body}
                    sourceId={note.sourceId}
                    questionId={note.questionId}
                    originLabel="la nota"
                  />
                  <ProjectNoteEditForm projectId={project.id} note={note} sources={sources} questions={project.questions} />
                  <ConfirmDeleteButton
                    url={`/api/projects/${project.id}/notes/${note.id}`}
                    label="Eliminar"
                    confirmLabel="Confirmar"
                    toastMessage="Nota eliminada."
                    fallbackError="No se pudo eliminar la nota."
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="empty-notes">Aún no hay notas guardadas.</p>}
        <ProjectNoteForm projectId={project.id} sources={sources} questions={project.questions} />
      </section>
      <div className="secondary-modules-stack">
        {project.enabledTools.glossary && (
          <DisclosureSection
            className="module-disclosure"
            summary="Glosario del proyecto (IREB)"
            badge={`${project.glossary.length} ${project.glossary.length === 1 ? 'término' : 'términos'}`}
          >
            <ProjectGlossarySection projectId={project.id} terms={project.glossary} />
          </DisclosureSection>
        )}
        {project.enabledTools.attachments && (
          <DisclosureSection
            className="module-disclosure"
            summary="Planos y archivos generales"
            badge={`${projectAttachments.length} ${projectAttachments.length === 1 ? 'archivo' : 'archivos'}`}
          >
            <ProjectAttachmentsPanel projectId={project.id} attachments={projectAttachments} />
          </DisclosureSection>
        )}
        <DisclosureSection
          className="module-disclosure"
          summary="Gobernanza, objetivos, riesgos y firmas"
          badge={profile.steps.some((step) => step.governanceTab) ? `Parte del proceso ${profile.name}` : 'Opcional'}
        >
          <ProjectGovernancePanel projectId={project.id} governance={project.governance} methodology={project.methodology} />
        </DisclosureSection>
      </div>
    </main>
  );
}
