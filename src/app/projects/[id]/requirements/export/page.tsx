import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PrintReportButton } from '../../../../../components/print-report-button.tsx';
import { displayRequirementId, priorityLabel, questionAnchorId, requirementCompletenessLabel, requirementKindLabel, reviewStateLabel } from '../../../../../features/discovery/export.ts';
import { analyzeMoscowBalance } from '../../../../../features/discovery/requirement-filters.ts';
import { readProjectExportReport } from '../../../../../features/discovery/repository.ts';
import { projectIdFromRoute, type CriterionReviewState, type RequirementKind, type RequirementPriorityCategory } from '../../../../../features/discovery/web.ts';

export const dynamic = 'force-dynamic';

export default async function RequirementsExportPage({ params }: { params: Promise<{ id?: string }> }) {
  let id: string;
  try { id = projectIdFromRoute((await params).id); } catch { notFound(); }
  const report = await readProjectExportReport(id);
  if (!report) notFound();
  const questionNumbers = new Map(report.questions.map((question, index) => [question.id, index + 1]));

  const openQuestionsCount = report.questions.filter((q) => q.status === 'open').length;
  const incompleteReqCount = report.requirements.filter((r) => !r.sourceId || !r.acceptanceCriterion).length;
  const pendingReviewCount = report.requirements.filter((r) => r.criterionReviewState === 'pending').length;
  const balance = analyzeMoscowBalance(report.requirements);
  const outOfScopeRequirements = report.requirements.filter((r) => r.priority === 'wont');

  return (
    <main className="export-shell">
      <nav className="export-navigation" aria-label="Navegación del informe">
        <Link href={`/projects/${id}/requirements`}>Volver a requisitos</Link>
        <Link href={`/projects/${id}#project-context`}>Editar contexto del proyecto</Link>
        <a href={`/api/projects/${id}/export?format=md`} download>Descargar Markdown (.md)</a>
        <a href={`/api/projects/${id}/export?format=csv`} download>Descargar Matriz (.csv)</a>
      </nav>
      <PrintReportButton />
      <aside className="export-checklist" aria-labelledby="pre-export-title">
        <h2 id="pre-export-title">Revisión antes de entregar</h2>
        <ul>
          <li>
            <strong>{openQuestionsCount}</strong> {openQuestionsCount === 1 ? 'pregunta abierta' : 'preguntas abiertas'} sin respuesta
          </li>
          <li>
            <strong>{incompleteReqCount}</strong> {incompleteReqCount === 1 ? 'requisito incompleto' : 'requisitos incompletos'} (sin fuente o sin criterio)
          </li>
          <li>
            <strong>{pendingReviewCount}</strong> {pendingReviewCount === 1 ? 'criterio pendiente' : 'criterios pendientes'} de revisión
          </li>
          <li>
            <strong>{balance.unprioritized}</strong> {balance.unprioritized === 1 ? 'requisito sin priorizar' : 'requisitos sin priorizar'}
            {balance.exceedsSixtyPercent ? ` · Alerta MoSCoW: ${balance.mustPercent}% en Must (> 60%)` : ''}
          </li>
        </ul>
      </aside>
      <article className="export-report" aria-labelledby="report-title">
        <header className="export-header">
          <p className="export-kicker">REQUISIA · ESPECIFICACIÓN DE REQUISITOS</p>
          <h1 id="report-title">{report.name}</h1>
          <p className="export-subtitle">Informe basado en datos guardados del proyecto</p>
          <dl className="export-meta">
            <div><dt>Proyecto</dt><dd>{report.name}</dd></div>
            <div><dt>Fecha de generación</dt><dd><time dateTime={new Date().toISOString()}>{new Intl.DateTimeFormat('es', { dateStyle: 'long' }).format(new Date())}</time></dd></div>
          </dl>
        </header>

        <section className="export-section" aria-labelledby="context-title">
          <h2 id="context-title">Contexto del proyecto</h2>
          <h3>Problema</h3>
          <p>{report.problem || <span className="export-muted">Aún no definido</span>}</p>
          <h3>Personas afectadas</h3>
          {report.affectedPeople?.length ? <ul>{report.affectedPeople.map((person, index) => <li key={`${index}-${person}`}>{person}</li>)}</ul> : <p className="export-muted">Aún no definido</p>}
          {report.assumptions?.length ? (
            <>
              <h3>Supuestos</h3>
              <ul>{report.assumptions.map((item, index) => <li key={`a-${index}`}>{item}</li>)}</ul>
            </>
          ) : null}
          {report.constraints?.length ? (
            <>
              <h3>Restricciones</h3>
              <ul>{report.constraints.map((item, index) => <li key={`c-${index}`}>{item}</li>)}</ul>
            </>
          ) : null}
        </section>

        <section className="export-section" aria-labelledby="requirements-title">
          <h2 id="requirements-title">Requisitos guardados</h2>
          {report.requirements.length ? report.requirements.map((requirement) => {
            const priority = requirement.priority ? {
              category: requirement.priority as RequirementPriorityCategory,
              rationale: requirement.priorityRationale ?? '',
            } : undefined;
            const source = report.sources.find((item) => item.id === requirement.sourceId);
            return (
              <section className="export-requirement" key={requirement.id} aria-labelledby={`export-req-${requirement.id}`}>
                <header className="export-requirement-heading">
                  <h3 id={`export-req-${requirement.id}`}>{displayRequirementId(requirement.codeNumber)}</h3>
                  <p className={source && requirement.acceptanceCriterion ? 'export-state' : 'export-state export-state-incomplete'}>
                    {requirementCompletenessLabel({ hasSource: Boolean(source), hasCriterion: Boolean(requirement.acceptanceCriterion) })}
                  </p>
                </header>
                <p className="export-statement">{requirement.statement}</p>
                <dl className="export-fields">
                  <div><dt>Tipo</dt><dd>{requirementKindLabel((requirement.kind ?? 'functional') as RequirementKind)}</dd></div>
                  <div><dt>Fuente</dt><dd>{source ? <><a href={source.url}>{source.title}</a><span className="export-url">{source.url}</span></> : <span className="export-missing">Falta una fuente de este proyecto</span>}</dd></div>
                  <div><dt>Criterio de aceptación</dt><dd>{requirement.acceptanceCriterion || <span className="export-missing">Falta definir el criterio</span>}</dd></div>
                  <div><dt>Estado de revisión del criterio</dt><dd>{reviewStateLabel(requirement.criterionReviewState as CriterionReviewState)}{requirement.criterionReviewState === 'pending' && ` · revisión ${requirement.criterionReviewRevision}`}</dd></div>
                  <div><dt>Prioridad MoSCoW</dt><dd>{priorityLabel(priority)}{priority && <span className="export-rationale">Justificación: {priority.rationale}</span>}</dd></div>
                  <div><dt>Preguntas vinculadas</dt><dd>{requirement.questionLinks.length ? <ul className="export-linked-questions">{requirement.questionLinks.map((question) => <li key={question.id}><a href={`#${questionAnchorId(question.id)}`}>{question.prompt} <span>({question.status === 'open' ? 'abierta' : 'resuelta'} · pregunta {questionNumbers.get(question.id) ?? 'sin número'})</span></a></li>)}</ul> : <span className="export-muted">Ninguna</span>}</dd></div>
                </dl>
              </section>
            );
          }) : <p className="export-muted">Aún no hay requisitos guardados.</p>}
        </section>

        {outOfScopeRequirements.length > 0 && (
          <section className="export-section" aria-labelledby="out-of-scope-title">
            <h2 id="out-of-scope-title">Fuera de alcance en esta entrega (Won&apos;t)</h2>
            <ul>
              {outOfScopeRequirements.map((req) => (
                <li key={req.id}>
                  <strong>{displayRequirementId(req.codeNumber)}:</strong> {req.statement}
                  {req.priorityRationale ? ` — ${req.priorityRationale}` : ''}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="export-section export-reference-section" aria-labelledby="sources-title">
          <h2 id="sources-title">Fuentes registradas</h2>
          {report.sources.length ? <ol>{report.sources.map((source) => <li key={source.id} id={`export-source-${source.id}`}><a href={source.url}>{source.title}</a><span className="export-url">{source.url}</span></li>)}</ol> : <p className="export-muted">Aún no hay fuentes guardadas.</p>}
        </section>

        <section className="export-section export-reference-section" aria-labelledby="questions-title">
          <h2 id="questions-title">Preguntas</h2>
          <h3>Preguntas abiertas</h3>
          {report.questions.filter((question) => question.status === 'open').length ? <ol>{report.questions.filter((question) => question.status === 'open').map((question) => {
            const index = report.questions.findIndex((item) => item.id === question.id);
            return <li key={question.id} id={questionAnchorId(question.id)}><strong>Pregunta {index + 1}</strong><p>{question.prompt}</p><span className="export-state">Abierta · sin respuesta</span></li>;
          })}</ol> : <p className="export-muted">Aún no hay preguntas abiertas.</p>}
          <h3>Preguntas resueltas</h3>
          {report.questions.filter((question) => question.status === 'resolved').length ? <ol>{report.questions.filter((question) => question.status === 'resolved').map((question) => {
            const index = report.questions.findIndex((item) => item.id === question.id);
            return <li key={question.id} id={questionAnchorId(question.id)}><strong>Pregunta {index + 1}</strong><p>{question.prompt}</p><span className="export-state">Resuelta</span><p><strong>Respuesta registrada:</strong> {question.answer}</p></li>;
          })}</ol> : <p className="export-muted">Aún no hay preguntas resueltas.</p>}
        </section>

        <footer className="export-footer">Este informe refleja los datos guardados. Los requisitos no representan aprobación ni conformidad con un estándar.</footer>
      </article>
    </main>
  );
}
