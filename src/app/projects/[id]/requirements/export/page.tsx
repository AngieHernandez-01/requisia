import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { PRIVATE_PAGE_ROBOTS } from '../../../../../lib/seo.ts';
import { PrintReportButton } from '../../../../../components/print-report-button.tsx';
import { Breadcrumbs } from '../../../../../components/ui/breadcrumbs.tsx';
import { DownloadIcon, PencilIcon } from '../../../../../components/ui/icons.tsx';
import {
  displayRequirementId,
  exportStandardLabel,
  nfrCategoryLabel,
  parseExportStandard,
  priorityLabel,
  questionAnchorId,
  requirementCompletenessLabel,
  requirementKindLabel,
  requirementKindShortLabel,
  reviewStateLabel,
  verificationMethodLabel,
} from '../../../../../features/discovery/export.ts';
import {
  APPROVAL_STATUS_LABELS,
  computeRiskSeverity,
  DEPENDENCY_RELATION_LABELS,
  lifecycleStateLabel,
  RISK_SCALE_LABELS,
  RISK_SEVERITY_LABELS,
  STAKEHOLDER_LEVEL_LABELS,
  VERSION_STATUS_LABELS,
} from '../../../../../features/discovery/governance.ts';
import { analyzeMoscowBalance } from '../../../../../features/discovery/requirement-filters.ts';
import { resolveActor } from '../../../../../features/auth/session.ts';
import { readProjectExportReport } from '../../../../../features/discovery/repository.ts';
import {
  EXPORT_STANDARD_OPTIONS,
  formatFlexiblePriority,
  getPrioritizationMeta,
  type PrioritizationMethod,
} from '../../../../../features/discovery/templates.ts';
import { isImageMimeType, projectIdFromRoute, type CriterionReviewState, type RequirementKind, type RequirementPriorityCategory } from '../../../../../features/discovery/web.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Especificación SRS y exportación',
  robots: PRIVATE_PAGE_ROBOTS,
};

export default async function RequirementsExportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id?: string }>;
  searchParams: Promise<{ standard?: string }>;
}) {
  let id: string;
  try { id = projectIdFromRoute((await params).id); } catch { notFound(); }
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') redirect('/login');
  const report = await readProjectExportReport(id, actor.userId);
  if (!report) notFound();
  const data = report;
  const projectDefaultStandard = parseExportStandard(data.exportStandard);
  const standard = parseExportStandard((await searchParams).standard, projectDefaultStandard);
  const prioritizationMethod = (data.prioritizationMethod || 'moscow') as PrioritizationMethod;
  const noPriority = prioritizationMethod === 'none';

  const questionNumbers = new Map(data.questions.map((question, index) => [question.id, index + 1]));
  const openQuestionsCount = data.questions.filter((q) => q.status === 'open').length;
  const resolvedQuestionsCount = data.questions.filter((q) => q.status === 'resolved').length;
  const incompleteReqCount = data.requirements.filter((r) => !r.sourceId || !r.acceptanceCriterion).length;
  const pendingReviewCount = data.requirements.filter((r) => r.criterionReviewState === 'pending').length;
  const balance = analyzeMoscowBalance(data.requirements);
  const priorityMeta = getPrioritizationMeta(prioritizationMethod);
  const unprioritizedReqCount = data.requirements.filter((r) => !r.priority && !r.priorityData).length;
  const prioritizedReqCount = data.requirements.length - unprioritizedReqCount;
  const functionalReqs = data.requirements.filter((r) => (r.kind || 'functional') !== 'non_functional');
  const nonFunctionalReqs = data.requirements.filter((r) => r.kind === 'non_functional');
  const outOfScopeRequirements = noPriority ? [] : data.requirements.filter((r) => r.priority === 'wont');
  const projectLevelAttachments = data.attachments.filter((att) => att.requirementId === null);

  function renderRequirementCard(requirement: (typeof data.requirements)[number]) {
    const priority = requirement.priority ? {
      category: requirement.priority as RequirementPriorityCategory,
      rationale: requirement.priorityRationale ?? '',
    } : undefined;
    const source = data.sources.find((item) => item.id === requirement.sourceId);
    const kind = (requirement.kind || 'functional') as RequirementKind;
    const nfrLabel = nfrCategoryLabel(requirement.nfrCategory);
    const reqAttachments = data.attachments.filter((att) => att.requirementId === requirement.id);
    const reqImages = reqAttachments.filter((att) => isImageMimeType(att.mimeType));
    const reqFiles = reqAttachments.filter((att) => !isImageMimeType(att.mimeType));
    const hasRichBlocks =
      Boolean(requirement.measurements?.length) ||
      Boolean(requirement.checklist?.length) ||
      Boolean(requirement.customTables?.length) ||
      reqAttachments.length > 0;
    return (
      <section className="export-requirement" key={requirement.id} aria-labelledby={`export-req-${requirement.id}`}>
        <header className="export-requirement-heading">
          <div className="export-req-id-group">
            <h3 id={`export-req-${requirement.id}`}>{displayRequirementId(requirement.codeNumber)}</h3>
            <span className="export-kind-chip">{requirementKindShortLabel(kind)}{nfrLabel ? ` · ${nfrLabel}` : ''}</span>
          </div>
          <p className={source && requirement.acceptanceCriterion ? 'export-state' : 'export-state export-state-incomplete'}>
            {requirementCompletenessLabel({ hasSource: Boolean(source), hasCriterion: Boolean(requirement.acceptanceCriterion) })}
          </p>
        </header>
        <p className="export-statement">{requirement.statement}</p>
        <dl className="export-fields">
          <div><dt>Tipo</dt><dd>{requirementKindLabel(kind)}{nfrLabel ? ` · ${nfrLabel}` : ''}</dd></div>
          {requirement.lifecycleState && requirement.lifecycleState !== 'draft' && (
            <div><dt>Ciclo de vida</dt><dd>{lifecycleStateLabel(requirement.lifecycleState)}</dd></div>
          )}
          {requirement.objectiveId && data.governance?.objectives?.find((o) => o.id === requirement.objectiveId) && (
            <div>
              <dt>Objetivo vinculado</dt>
              <dd>
                {(() => {
                  const obj = data.governance?.objectives?.find((o) => o.id === requirement.objectiveId);
                  return obj ? `${obj.code} · ${obj.title}` : '';
                })()}
              </dd>
            </div>
          )}
          {requirement.dependencies?.length ? (
            <div>
              <dt>Dependencias / Conflictos</dt>
              <dd>
                {requirement.dependencies.map((dep, idx) => {
                  const target = data.requirements.find((r) => r.id === dep.targetRequirementId);
                  const code = displayRequirementId(target?.codeNumber ?? dep.targetRequirementId);
                  return (
                    <span key={`${dep.targetRequirementId}-${idx}`}>
                      {idx > 0 ? ' · ' : ''}
                      <strong>{DEPENDENCY_RELATION_LABELS[dep.relation]} {code}</strong>
                      {dep.note ? ` (${dep.note})` : ''}
                    </span>
                  );
                })}
              </dd>
            </div>
          ) : null}
          <div><dt>Método de verificación</dt><dd>{verificationMethodLabel(requirement.verificationMethod)}</dd></div>
          <div><dt>Fuente</dt><dd>{source ? <><a href={source.url}>{source.title}</a><span className="export-url">{source.url}</span></> : <span className="export-missing">Falta una fuente de este proyecto</span>}</dd></div>
          <div><dt>{standard === 'agile' ? 'Fit Criterion (BDD)' : 'Criterio de aceptación'}</dt><dd>{requirement.acceptanceCriterion || <span className="export-missing">Falta definir el criterio</span>}</dd></div>
          <div><dt>Estado de revisión del criterio</dt><dd>{reviewStateLabel(requirement.criterionReviewState as CriterionReviewState)}{requirement.criterionReviewState === 'pending' && ` · revisión ${requirement.criterionReviewRevision}`}</dd></div>
          {!noPriority && <div><dt>Prioridad</dt><dd>{(() => {
            const flex = formatFlexiblePriority(prioritizationMethod, requirement.priorityData, requirement.priority, requirement.priorityRationale);
            if (flex) {
              return <>{flex.label}{flex.rationale && <span className="export-rationale">Justificación: {flex.rationale}</span>}</>;
            }
            return <>{priorityLabel(priority)}{priority && <span className="export-rationale">Justificación: {priority.rationale}</span>}</>;
          })()}</dd></div>}
          <div><dt>Preguntas vinculadas</dt><dd>{requirement.questionLinks.length ? <ul className="export-linked-questions">{requirement.questionLinks.map((question) => <li key={question.id}><a href={`#${questionAnchorId(question.id)}`}>{question.prompt} <span>({question.status === 'open' ? 'abierta' : 'resuelta'} · pregunta {questionNumbers.get(question.id) ?? 'sin número'})</span></a></li>)}</ul> : <span className="export-muted">Ninguna</span>}</dd></div>
        </dl>
        {hasRichBlocks && (
          <div className="export-rich-blocks">
            {requirement.measurements?.length ? (
              <div className="export-subblock">
                <h4>Medidas y parámetros</h4>
                <table className="export-subtable">
                  <thead>
                    <tr>
                      <th>Parámetro</th>
                      <th>Valor</th>
                      <th>Unidad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requirement.measurements.map((m, idx) => (
                      <tr key={`m-${idx}`}>
                        <td>{m.label}</td>
                        <td><strong>{m.value}</strong></td>
                        <td>{m.unit || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {requirement.checklist?.length ? (
              <div className="export-subblock">
                <h4>Checklist ({requirement.checklist.filter((i) => i.checked).length}/{requirement.checklist.length})</h4>
                <ul className="export-checklist-list">
                  {requirement.checklist.map((item) => (
                    <li key={item.id}>
                      <span aria-hidden="true">{item.checked ? '☑' : '☐'}</span>{' '}
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {requirement.customTables?.map((table) => (
              <div key={table.id} className="export-subblock">
                <h4>{table.title}</h4>
                <div className="export-table-wrap">
                  <table className="export-subtable">
                    <thead>
                      <tr>
                        {table.columns.map((col, cIdx) => (
                          <th key={`${table.id}-h-${cIdx}`}>{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map((row, rIdx) => (
                        <tr key={`${table.id}-r-${rIdx}`}>
                          {row.map((cell, cIdx) => (
                            <td key={`${table.id}-c-${rIdx}-${cIdx}`}>{cell || '—'}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}

            {reqImages.length > 0 && (
              <div className="export-subblock">
                <h4>Planos e imágenes adjuntas</h4>
                <div className="export-figures-grid">
                  {reqImages.map((img) => (
                    <figure key={img.id} className="export-figure">
                      <img src={`/api/projects/${id}/attachments/${img.id}`} alt={img.title} />
                      <figcaption>{img.title} · {img.fileName}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}

            {reqFiles.length > 0 && (
              <div className="export-subblock">
                <h4>Documentos adjuntos</h4>
                <ul>
                  {reqFiles.map((file) => (
                    <li key={file.id}>
                      <a href={`/api/projects/${id}/attachments/${file.id}`} target="_blank" rel="noreferrer">
                        {file.title}
                      </a>{' '}
                      <span className="export-muted">({file.fileName})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <main className="export-shell">
      <div className="export-screen-chrome">
        <Breadcrumbs
          items={[
            { label: 'Todos los proyectos', href: '/#projects' },
            { label: report.name, href: `/projects/${id}` },
            { label: 'Requisitos', href: `/projects/${id}/requirements` },
            { label: 'Especificación SRS' },
          ]}
        />

        <div className="export-toolbar-card">
          <div className="export-toolbar-top">
            <div>
              <p className="eyebrow">ESPECIFICACIÓN ENTREGABLE (SRS)</p>
              <h2 className="export-toolbar-title">Formato y descarga del documento</h2>
            </div>
            <PrintReportButton />
          </div>

          <div className="export-standard-bar" role="group" aria-label="Elegir estándar de especificación">
            <span className="export-standard-label">Estándar del documento:</span>
            <div className="export-standard-pills">
              {EXPORT_STANDARD_OPTIONS.map((item) => (
                <Link
                  key={item.id}
                  href={`/projects/${id}/requirements/export?standard=${item.id}`}
                  className={`export-standard-pill${standard === item.id ? ' is-active' : ''}`}
                  aria-current={standard === item.id ? 'true' : undefined}
                >
                  <span>{item.short}</span>
                  <small>{item.badge}</small>
                </Link>
              ))}
            </div>
          </div>

          <nav className="export-navigation" aria-label="Navegación del informe">
            <Link href={`/projects/${id}/requirements`} className="secondary-button compact-button">
              Volver a requisitos
            </Link>
            <Link href={`/projects/${id}#project-context`} className="secondary-button compact-button">
              <PencilIcon size={14} />
              <span>Editar contexto del proyecto</span>
            </Link>
            <a href={`/api/projects/${id}/export?format=md&standard=${standard}`} download className="secondary-button compact-button">
              <DownloadIcon size={14} />
              <span>Descargar Markdown (.md)</span>
            </a>
            <a href={`/api/projects/${id}/export?format=csv`} download className="secondary-button compact-button">
              <DownloadIcon size={14} />
              <span>Descargar Matriz (.csv)</span>
            </a>
          </nav>
        </div>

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
            {!noPriority && <li>
              <strong>{unprioritizedReqCount}</strong> {unprioritizedReqCount === 1 ? 'requisito sin priorizar' : 'requisitos sin priorizar'}
              {prioritizationMethod === 'moscow' && balance.exceedsSixtyPercent ? ` · Alerta MoSCoW: ${balance.mustPercent}% en Must (> 60%)` : ''}
            </li>}
          </ul>
        </aside>
      </div>

      <article className="export-report" aria-labelledby="report-title">
        <header className="export-header">
          <div className="export-header-badges">
            <p className="export-kicker">REQUISIA · ESPECIFICACIÓN DE REQUISITOS (SRS)</p>
            <span className="export-standard-badge">{exportStandardLabel(standard)}</span>
          </div>
          <h1 id="report-title">{report.name}</h1>
          <p className="export-subtitle">Informe basado en datos guardados del proyecto</p>
          {standard === 'ieee830' && (
            <p className="export-standard-note">
              Nota académica: IEEE 830-1998 fue sustituido oficialmente por ISO/IEC/IEEE 29148:2018; esta plantilla conserva la estructura clásica para entregas que aún la solicitan.
            </p>
          )}
          <dl className="export-meta">
            <div><dt>Proyecto</dt><dd>{report.name}</dd></div>
            <div><dt>Estándar aplicado</dt><dd>{exportStandardLabel(standard)}</dd></div>
            <div><dt>Fecha de generación</dt><dd><time dateTime={new Date().toISOString()}>{new Intl.DateTimeFormat('es', { dateStyle: 'long' }).format(new Date())}</time></dd></div>
          </dl>

          <div className="export-table-wrap export-summary-wrap">
            <table className="export-summary-table" aria-label="Resumen ejecutivo del proyecto">
              <thead>
                <tr>
                  <th>Total requisitos</th>
                  <th>Funcionales (FR)</th>
                  <th>No funcionales (NFR)</th>
                  {!noPriority && (
                    <th>
                      {prioritizationMethod === 'moscow'
                        ? "Must / Should / Could / Won't"
                        : `Priorizados (${data.customPrioritization?.name || priorityMeta.shortLabel})`}
                    </th>
                  )}
                  <th>Preguntas (Abiertas / Resueltas)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>{report.requirements.length}</strong></td>
                  <td>{functionalReqs.length}</td>
                  <td>{nonFunctionalReqs.length}</td>
                  {!noPriority && (
                    <td>
                      {prioritizationMethod === 'moscow'
                        ? `${balance.must} / ${balance.should} / ${balance.could} / ${balance.wont}`
                        : `${prioritizedReqCount} / ${report.requirements.length}`}
                    </td>
                  )}
                  <td>{openQuestionsCount} / {resolvedQuestionsCount}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </header>

        <section className="export-section" aria-labelledby="context-title">
          <h2 id="context-title">
            {standard === 'ieee830' ? '1. Introducción y descripción general' : '1. Propósito, contexto y actores'}
          </h2>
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
          {data.governance?.generalObjective ? (
            <>
              <h3>Objetivo general</h3>
              <p>{data.governance.generalObjective}</p>
            </>
          ) : null}
          {data.governance?.objectives?.length ? (
            <>
              <h3>Objetivos específicos</h3>
              <ul>
                {data.governance.objectives.map((obj) => (
                  <li key={obj.id}><strong>{obj.code}:</strong> {obj.title}</li>
                ))}
              </ul>
            </>
          ) : null}
          {data.governance?.inScope?.length ? (
            <>
              <h3>Dentro de alcance (In-Scope)</h3>
              <ul>{data.governance.inScope.map((item, idx) => <li key={`in-${idx}`}>{item}</li>)}</ul>
            </>
          ) : null}
          {data.governance?.outOfScope?.length ? (
            <>
              <h3>Fuera de alcance (Out-of-Scope)</h3>
              <ul>{data.governance.outOfScope.map((item, idx) => <li key={`out-${idx}`}>{item}</li>)}</ul>
            </>
          ) : null}
        </section>

        <section className="export-section" aria-labelledby="rtm-export-title">
          <h2 id="rtm-export-title">2. Matriz de trazabilidad (RTM)</h2>
          {report.requirements.length ? (
            <div className="export-table-wrap">
              <table className="export-rtm-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Tipo</th>
                    <th>Requisito</th>
                    {!noPriority && <th>Prioridad</th>}
                    <th>Verificación</th>
                    <th>Fuente</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {report.requirements.map((req) => {
                    const kind = (req.kind || 'functional') as RequirementKind;
                    const isIncomplete = !req.sourceId || !req.acceptanceCriterion;
                    const flex = formatFlexiblePriority(
                      prioritizationMethod,
                      req.priorityData,
                      req.priority,
                      req.priorityRationale,
                    );
                    return (
                      <tr key={req.id}>
                        <td className="export-nowrap"><strong>{displayRequirementId(req.codeNumber)}</strong></td>
                        <td className="export-nowrap">{requirementKindShortLabel(kind)}</td>
                        <td>{req.statement}</td>
                        {!noPriority && (
                          <td className="export-nowrap">
                            {flex ? flex.short : req.priority ? req.priority.toUpperCase() : 'Sin priorizar'}
                          </td>
                        )}
                        <td className="export-nowrap">{verificationMethodLabel(req.verificationMethod)}</td>
                        <td>{req.sourceTitle ?? <span className="export-missing">Falta fuente</span>}</td>
                        <td className="export-nowrap">{isIncomplete ? <span className="export-missing">Incompleto</span> : 'Completo'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className="export-muted">Aún no hay requisitos guardados.</p>}
        </section>

        {standard === 'agile' ? (
          <section className="export-section" aria-labelledby="requirements-title">
            <h2 id="requirements-title">{noPriority ? '3. Backlog' : '3. Backlog priorizado (MoSCoW)'}</h2>
            {report.requirements.length ? report.requirements.map(renderRequirementCard) : <p className="export-muted">Aún no hay requisitos guardados.</p>}
          </section>
        ) : (
          <>
            <section className="export-section" aria-labelledby="requirements-title">
              <h2 id="requirements-title">3. Requisitos funcionales (FR)</h2>
              {functionalReqs.length ? functionalReqs.map(renderRequirementCard) : <p className="export-muted">No hay requisitos funcionales registrados.</p>}
            </section>
            <section className="export-section" aria-labelledby="nfr-requirements-title">
              <h2 id="nfr-requirements-title">4. Requisitos no funcionales (NFR)</h2>
              {nonFunctionalReqs.length ? nonFunctionalReqs.map(renderRequirementCard) : <p className="export-muted">No hay requisitos no funcionales registrados.</p>}
            </section>
          </>
        )}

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

        {data.governance?.stakeholders?.length ? (
          <section className="export-section" aria-labelledby="stakeholders-export-title">
            <h2 id="stakeholders-export-title">Matriz de Stakeholders</h2>
            <div className="export-table-wrap">
              <table className="export-subtable export-wide-table">
                <thead>
                  <tr>
                    <th>Interesado</th>
                    <th>Rol</th>
                    <th>Nivel de decisión</th>
                    <th>Interés / Expectativa</th>
                  </tr>
                </thead>
                <tbody>
                  {data.governance.stakeholders.map((s) => (
                    <tr key={s.id}>
                      <td><strong>{s.name}</strong></td>
                      <td>{s.role}</td>
                      <td className="export-nowrap">{STAKEHOLDER_LEVEL_LABELS[s.decisionLevel]}</td>
                      <td>{s.interest || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {data.governance?.risks?.length ? (
          <section className="export-section" aria-labelledby="risks-export-title">
            <h2 id="risks-export-title">Matriz de Riesgos</h2>
            <div className="export-table-wrap">
              <table className="export-subtable export-wide-table">
                <thead>
                  <tr>
                    <th>Riesgo</th>
                    <th>Probabilidad</th>
                    <th>Impacto</th>
                    <th>Nivel</th>
                    <th>Plan de mitigación</th>
                    <th>Responsable</th>
                  </tr>
                </thead>
                <tbody>
                  {data.governance.risks.map((r) => {
                    const sev = computeRiskSeverity(r.probability, r.impact);
                    return (
                      <tr key={r.id}>
                        <td><strong>{r.title}</strong></td>
                        <td className="export-nowrap">{RISK_SCALE_LABELS[r.probability]}</td>
                        <td className="export-nowrap">{RISK_SCALE_LABELS[r.impact]}</td>
                        <td className="export-nowrap"><strong>{RISK_SEVERITY_LABELS[sev]}</strong></td>
                        <td>{r.mitigation}</td>
                        <td>{r.owner || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {data.glossary?.length ? (
          <section className="export-section" aria-labelledby="glossary-export-title">
            <h2 id="glossary-export-title">Glosario del proyecto (IREB)</h2>
            <div className="export-table-wrap">
              <table className="export-subtable">
                <thead>
                  <tr>
                    <th>Término</th>
                    <th>Definición</th>
                  </tr>
                </thead>
                <tbody>
                  {data.glossary.map((entry) => (
                    <tr key={entry.id}>
                      <td><strong>{entry.term}</strong></td>
                      <td>{entry.definition}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {data.governance?.versions?.length ? (
          <section className="export-section" aria-labelledby="versions-export-title">
            <h2 id="versions-export-title">Control de Versiones</h2>
            <div className="export-table-wrap">
              <table className="export-subtable export-wide-table">
                <thead>
                  <tr>
                    <th>Versión</th>
                    <th>Fecha</th>
                    <th>Autor</th>
                    <th>Estado</th>
                    <th>Resumen de cambios</th>
                  </tr>
                </thead>
                <tbody>
                  {data.governance.versions.map((v) => (
                    <tr key={v.id}>
                      <td className="export-nowrap"><strong>{v.version}</strong></td>
                      <td className="export-nowrap">{v.date}</td>
                      <td>{v.author}</td>
                      <td className="export-nowrap">{VERSION_STATUS_LABELS[v.status]}</td>
                      <td>{v.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {data.governance?.signoffs?.length ? (
          <section className="export-section" aria-labelledby="signoffs-export-title">
            <h2 id="signoffs-export-title">Aprobación y Firmas</h2>
            <div className="export-table-wrap">
              <table className="export-subtable export-wide-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Rol / Cargo</th>
                    <th>Estado</th>
                    <th>Fecha</th>
                    <th>Firma</th>
                  </tr>
                </thead>
                <tbody>
                  {data.governance.signoffs.map((sig) => (
                    <tr key={sig.id}>
                      <td><strong>{sig.name}</strong></td>
                      <td>{sig.role}</td>
                      <td className="export-nowrap">{APPROVAL_STATUS_LABELS[sig.status]}</td>
                      <td className="export-nowrap">{sig.date || '—'}</td>
                      <td className="export-nowrap"><span className="export-signature-line" aria-hidden="true" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {projectLevelAttachments.length > 0 && (
          <section className="export-section" aria-labelledby="attachments-annex-title">
            <h2 id="attachments-annex-title">Anexo de planos y archivos adjuntos</h2>
            <div className="export-figures-grid">
              {projectLevelAttachments.filter((att) => isImageMimeType(att.mimeType)).map((img) => (
                <figure key={img.id} className="export-figure">
                  <img src={`/api/projects/${id}/attachments/${img.id}`} alt={img.title} />
                  <figcaption>{img.title} · {img.fileName}</figcaption>
                </figure>
              ))}
            </div>
            {projectLevelAttachments.some((att) => !isImageMimeType(att.mimeType)) && (
              <ul>
                {projectLevelAttachments.filter((att) => !isImageMimeType(att.mimeType)).map((file) => (
                  <li key={file.id}>
                    <a href={`/api/projects/${id}/attachments/${file.id}`} target="_blank" rel="noreferrer">{file.title}</a>{' '}
                    <span className="export-muted">({file.fileName})</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <footer className="export-footer">Este informe refleja los datos guardados. Los requisitos no representan aprobación ni conformidad formal con un estándar.</footer>
      </article>
    </main>
  );
}
