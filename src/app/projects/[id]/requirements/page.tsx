import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CriterionReviewForm, RequirementForm, RequirementPriorityForm, RequirementQuestionLinksForm } from '../../../../components/requirements/requirement-forms.tsx';
import { listOpenProjectQuestions, listProjectRequirements, listProjectSources, readProject } from '../../../../features/discovery/repository.ts';
import { projectIdFromRoute, type CriterionReviewState } from '../../../../features/discovery/web.ts';

export const dynamic = 'force-dynamic';

function displayRequirementId(id: number) {
  return `REQ-${String(id).padStart(3, '0')}`;
}

const priorityLabels: Record<string, string> = {
  must: 'Must · imprescindible para la entrega',
  should: 'Should · importante, con alternativa temporal',
  could: 'Could · aporta valor si hay capacidad',
  wont: "Won't · no en esta entrega",
};

export default async function RequirementsPage({ params }: { params: Promise<{ id?: string }> }) {
  let id: string;
  try { id = projectIdFromRoute((await params).id); } catch { notFound(); }
  const project = await readProject(id);
  if (!project) notFound();
  const [sources, requirements, questions] = await Promise.all([listProjectSources(id), listProjectRequirements(id), listOpenProjectQuestions(id)]);

  return (
    <main className="shell detail-shell requirements-shell">
      <Link href={`/projects/${id}`} className="back-link">Volver al levantamiento</Link>
      <section className="intro detail-intro" aria-labelledby="page-title">
        <p className="eyebrow">REQUISITOS · {project.name}</p>
        <h1 id="page-title" className="detail-title">Borradores de requisitos</h1>
        <p className="lead">Convierte evidencia en requisitos editables. Los campos faltantes quedan señalados; un borrador no representa aprobación.</p>
        <Link href="#new-requirement" className="requirements-link">Nuevo requisito</Link>
        <Link href={`/projects/${id}/requirements/export`} className="requirements-link">Exportar PDF</Link>
      </section>

      <section className="panel requirements-panel" aria-labelledby="requirements-heading">
        <div className="section-heading">
          <h2 id="requirements-heading">Requisitos del proyecto</h2>
          <span>{requirements.length} {requirements.length === 1 ? 'requisito' : 'requisitos'}</span>
        </div>
        {requirements.length ? (
          <ul className="requirement-list">
            {requirements.map((requirement) => {
              const missing: string[] = [];
              if (!requirement.sourceId) missing.push('fuente');
              if (!requirement.acceptanceCriterion) missing.push('criterio de aceptación');
              return (
                <li key={requirement.id} className="requirement-item" id={`requirement-${requirement.id}`}>
                  <div className="requirement-heading">
                    <strong>{displayRequirementId(requirement.id)}</strong>
                    <span className={missing.length ? 'requirement-status incomplete' : 'requirement-status'}>
                      {missing.length ? `Borrador incompleto: falta ${missing.join(' y ')}` : 'Campos registrados · no implica aprobación'}
                    </span>
                  </div>
                  <p className="requirement-statement">{requirement.statement}</p>
                  <p className="requirement-priority">
                    <strong>Prioridad:</strong>{' '}
                    <span>{requirement.priority ? priorityLabels[requirement.priority] : 'Sin priorizar'}</span>
                  </p>
                  {requirement.priorityRationale && <p className="priority-rationale"><strong>Justificación:</strong> {requirement.priorityRationale}</p>}
                  <dl className="requirement-evidence">
                    <div>
                      <dt>Fuente</dt>
                      <dd>{requirement.sourceId && requirement.sourceTitle
                        ? <Link href={`/projects/${id}#source-${requirement.sourceId}`}>{requirement.sourceTitle}</Link>
                        : <span className="muted">Falta una fuente de este proyecto</span>}</dd>
                    </div>
                    <div>
                      <dt>Criterio de aceptación</dt>
                      <dd>
                        {requirement.acceptanceCriterion || <span className="muted">Falta definir el criterio</span>}
                        {requirement.questionLinks.length > 0 && (
                            <ul className="requirement-question-links" aria-label="Preguntas vinculadas">
                            {requirement.questionLinks.map((question) => (
                              <li key={question.id}><Link href={`/projects/${id}#question-${question.id}`}>{question.prompt} · {question.status === 'open' ? 'abierta' : 'resuelta'}</Link></li>
                            ))}
                          </ul>
                        )}
                      </dd>
                    </div>
                  </dl>
                  <CriterionReviewForm projectId={id} requirement={{
                    id: requirement.id,
                    revision: requirement.criterionReviewRevision,
                    acceptanceCriterion: requirement.acceptanceCriterion,
                    state: requirement.criterionReviewState as CriterionReviewState,
                  }} />
                  <RequirementQuestionLinksForm projectId={id} requirement={requirement} questions={questions} />
                  <details className="requirement-edit">
                    <summary>Editar {displayRequirementId(requirement.id)}</summary>
                    <RequirementForm projectId={id} sources={sources} requirement={requirement} />
                  </details>
                  <RequirementPriorityForm projectId={id} requirement={requirement} />
                </li>
              );
            })}
          </ul>
        ) : <p className="empty-requirements">Aún no hay requisitos. Empieza con un enunciado; puedes añadir la evidencia y el criterio después.</p>}
      </section>

      <section id="new-requirement" className="panel new-requirement-panel" aria-labelledby="new-requirement-heading">
        <h2 id="new-requirement-heading">Nuevo requisito</h2>
        <RequirementForm projectId={id} sources={sources} />
      </section>
    </main>
  );
}
