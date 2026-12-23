import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { PRIVATE_PAGE_ROBOTS } from '../../../../../lib/seo.ts';
import { PrintReportButton } from '../../../../../components/print-report-button.tsx';
import { Breadcrumbs } from '../../../../../components/ui/breadcrumbs.tsx';
import { DownloadIcon, PencilIcon } from '../../../../../components/ui/icons.tsx';
import {
  backlogOrderNote,
  blockRequirements,
  checklistGroups,
  criterionLabelFor,
  displayRequirementId,
  exportStandardLabel,
  goalLabelFor,
  nfrCategoryLabel,
  outOfScopeRequirements,
  parseExportStandard,
  questionAnchorId,
  rationaleLabelFor,
  reportContext,
  reportRequirementState,
  reportSections,
  requirementKindLabel,
  requirementKindShortLabel,
  reviewStateLabel,
  specSheetRows,
  verificationMethodLabel,
  type ReportBlockKey,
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
import { getMethodologyProfile, requirementMissing } from '../../../../../features/discovery/methodology.ts';
import { analyzeMoscowBalance } from '../../../../../features/discovery/requirement-filters.ts';
import { resolveActor } from '../../../../../features/auth/session.ts';
import { readProjectExportReport } from '../../../../../features/discovery/repository.ts';
import {
  currentPriorityData,
  EXPORT_STANDARD_OPTIONS,
  formatFlexiblePriority,
  getPrioritizationMeta,
  hasCurrentPriority,
} from '../../../../../features/discovery/templates.ts';
import { isImageMimeType, projectIdFromRoute, type CriterionReviewState, type RequirementKind } from '../../../../../features/discovery/web.ts';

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
  const context = reportContext(data);
  const prioritizationMethod = context.prioritizationMethod;
  const noPriority = prioritizationMethod === 'none';
  const gov = data.governance;
  const standardOption = EXPORT_STANDARD_OPTIONS.find((item) => item.id === standard);
  const sections = reportSections(data, standard);

  const questionNumbers = new Map(data.questions.map((question, index) => [question.id, index + 1]));
  const openQuestionsCount = data.questions.filter((q) => q.status === 'open').length;
  const resolvedQuestionsCount = data.questions.filter((q) => q.status === 'resolved').length;
  const notReadyCount = data.requirements.filter((r) => requirementMissing(r, context).length > 0).length;
  const pendingReviewCount = data.requirements.filter((r) => r.criterionReviewState === 'pending').length;
  const balance = analyzeMoscowBalance(data.requirements.map((r) => ({ priority: currentPriorityData(r, prioritizationMethod)?.value ?? null })));
  const priorityMeta = getPrioritizationMeta(prioritizationMethod);
  const prioritizedReqCount = data.requirements.filter((r) => hasCurrentPriority(r, prioritizationMethod)).length;
  const unprioritizedReqCount = data.requirements.length - prioritizedReqCount;
  const functionalCount = data.requirements.filter((r) => (r.kind || 'functional') !== 'non_functional').length;
  const projectLevelAttachments = data.attachments.filter((att) => att.requirementId === null);

  function renderRequirementCard(requirement: (typeof data.requirements)[number]) {
    const source = data.sources.find((item) => item.id === requirement.sourceId);
    const kind = (requirement.kind || 'functional') as RequirementKind;
    const nfrLabel = nfrCategoryLabel(requirement.nfrCategory);
    const missing = requirementMissing(requirement, context);
    const flex = formatFlexiblePriority(prioritizationMethod, requirement.priorityData, requirement.priority, requirement.priorityRationale);
    const objective = requirement.objectiveId ? gov.objectives?.find((o) => o.id === requirement.objectiveId) : undefined;
    const reqAttachments = data.attachments.filter((att) => att.requirementId === requirement.id);
    const reqImages = reqAttachments.filter((att) => isImageMimeType(att.mimeType));
    const reqFiles = reqAttachments.filter((att) => !isImageMimeType(att.mimeType));
    const hasRichBlocks =
      Boolean(requirement.measurements?.length) ||
      Boolean(requirement.checklist?.length) ||
      Boolean(requirement.customTables?.length) ||
      reqAttachments.length > 0;
    const richBlocks = hasRichBlocks ? (
      <div className="export-rich-blocks">
        {requirement.measurements?.length ? (
          <div className="export-subblock">
            <h4>Medidas y parámetros</h4>
            <table className="export-subtable">
              <thead><tr><th>Parámetro</th><th>Valor</th><th>Unidad</th></tr></thead>
              <tbody>
                {requirement.measurements.map((m, idx) => (
                  <tr key={`m-${idx}`}><td>{m.label}</td><td><strong>{m.value}</strong></td><td>{m.unit || '—'}</td></tr>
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
                <li key={item.id}><span aria-hidden="true">{item.checked ? '☑' : '☐'}</span> <span>{item.text}</span></li>
              ))}
            </ul>
          </div>
        ) : null}
        {requirement.customTables?.map((table) => (
          <div key={table.id} className="export-subblock">
            <h4>{table.title}</h4>
            <div className="export-table-wrap">
              <table className="export-subtable">
                <thead><tr>{table.columns.map((col, cIdx) => <th key={`${table.id}-h-${cIdx}`}>{col}</th>)}</tr></thead>
                <tbody>
                  {table.rows.map((row, rIdx) => (
                    <tr key={`${table.id}-r-${rIdx}`}>{row.map((value, cIdx) => <td key={`${table.id}-c-${rIdx}-${cIdx}`}>{value || '—'}</td>)}</tr>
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
                  <a href={`/api/projects/${id}/attachments/${file.id}`} target="_blank" rel="noreferrer">{file.title}</a>{' '}
                  <span className="export-muted">({file.fileName})</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    ) : null;

    return (
      <section className="export-requirement" key={requirement.id} aria-labelledby={`export-req-${requirement.id}`}>
        <header className="export-requirement-heading">
          <div className="export-req-id-group">
            <h3 id={`export-req-${requirement.id}`}>{displayRequirementId(requirement.codeNumber)}</h3>
            <span className="export-kind-chip">{requirementKindShortLabel(kind)}{nfrLabel ? ` · ${nfrLabel}` : ''}</span>
          </div>
          <p className={missing.length ? 'export-state export-state-incomplete' : 'export-state'}>
            {reportRequirementState(requirement, context)}
          </p>
        </header>
        <p className="export-statement">{requirement.statement}</p>
        {standard === 'technical_sheet' && richBlocks}
        <dl className="export-fields">
          <div><dt>Tipo</dt><dd>{requirementKindLabel(kind)}{nfrLabel ? ` · ${nfrLabel}` : ''}</dd></div>
          {objective && <div><dt>Objetivo vinculado</dt><dd>{objective.code} · {objective.title}</dd></div>}
          {requirement.dependencies?.length ? (
            <div>
              <dt>Dependencias / Conflictos</dt>
              <dd>
                {requirement.dependencies.map((dep, idx) => {
                  const target = data.requirements.find((r) => r.id === dep.targetRequirementId);
                  return (
                    <span key={`${dep.targetRequirementId}-${idx}`}>
                      {idx > 0 ? ' · ' : ''}
                      <strong>{DEPENDENCY_RELATION_LABELS[dep.relation]} {displayRequirementId(target?.codeNumber ?? dep.targetRequirementId)}</strong>
                      {dep.note ? ` (${dep.note})` : ''}
                    </span>
                  );
                })}
              </dd>
            </div>
          ) : null}
          <div><dt>Método de verificación</dt><dd>{verificationMethodLabel(requirement.verificationMethod)}</dd></div>
          {!noPriority && (
            <div>
              <dt>Prioridad</dt>
              <dd>{flex ? flex.label : 'Sin priorizar'}{flex?.rationale && <span className="export-rationale">{rationaleLabelFor(standard)}: {flex.rationale}</span>}</dd>
            </div>
          )}
          <div><dt>Fuente</dt><dd>{source ? <><a href={source.url}>{source.title}</a><span className="export-url">{source.url}</span></> : <span className="export-muted">Sin fuente registrada</span>}</dd></div>
          <div><dt>{criterionLabelFor(standard, data)}</dt><dd>{requirement.acceptanceCriterion || <span className="export-missing">Falta definir el criterio</span>}</dd></div>
          {requirement.criterionReviewState !== 'not_requested' && (
            <div><dt>Revisión del criterio</dt><dd>{reviewStateLabel(requirement.criterionReviewState as CriterionReviewState)}{requirement.criterionReviewState === 'pending' && ` · revisión ${requirement.criterionReviewRevision}`}</dd></div>
          )}
          {requirement.questionLinks.length > 0 && (
            <div><dt>Preguntas vinculadas</dt><dd><ul className="export-linked-questions">{requirement.questionLinks.map((question) => <li key={question.id}><a href={`#${questionAnchorId(question.id)}`}>{question.prompt} <span>({question.status === 'open' ? 'abierta' : 'resuelta'} · pregunta {questionNumbers.get(question.id) ?? 'sin número'})</span></a></li>)}</ul></dd></div>
          )}
        </dl>
        {standard !== 'technical_sheet' && richBlocks}
      </section>
    );
  }

  function renderBlock(key: ReportBlockKey) {
    switch (key) {
      case 'purpose':
        return (
          <>
            <h4>Problema</h4>
            <p>{data.problem || <span className="export-muted">Aún no definido</span>}</p>
            {gov.generalObjective ? <><h4>{goalLabelFor(standard, data)}</h4><p>{gov.generalObjective}</p></> : null}
            {gov.objectives?.length ? (
              <>
                <h4>Objetivos específicos</h4>
                <ul>{gov.objectives.map((obj) => <li key={obj.id}><strong>{obj.code}:</strong> {obj.title}</li>)}</ul>
              </>
            ) : null}
          </>
        );
      case 'scope':
        return (
          <>
            {gov.inScope?.length ? <><h4>Dentro de alcance</h4><ul>{gov.inScope.map((item, idx) => <li key={`in-${idx}`}>{item}</li>)}</ul></> : null}
            {gov.outOfScope?.length ? <><h4>Fuera de alcance</h4><ul>{gov.outOfScope.map((item, idx) => <li key={`out-${idx}`}>{item}</li>)}</ul></> : null}
          </>
        );
      case 'stakeholders':
        return gov.stakeholders.length ? (
          <div className="export-table-wrap">
            <table className="export-subtable export-wide-table">
              <thead><tr><th>Interesado</th><th>Rol</th><th>Nivel de decisión</th><th>Interés / Expectativa</th></tr></thead>
              <tbody>
                {gov.stakeholders.map((s) => (
                  <tr key={s.id}><td><strong>{s.name}</strong></td><td>{s.role || '—'}</td><td className="export-nowrap">{STAKEHOLDER_LEVEL_LABELS[s.decisionLevel]}</td><td>{s.interest || '—'}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="export-muted">Aún no definido</p>;
      case 'definitions':
        return (
          <div className="export-table-wrap">
            <table className="export-subtable">
              <thead><tr><th>Término</th><th>Definición</th></tr></thead>
              <tbody>{(data.glossary ?? []).map((entry) => <tr key={entry.id}><td><strong>{entry.term}</strong></td><td>{entry.definition}</td></tr>)}</tbody>
            </table>
          </div>
        );
      case 'references':
        return data.sources.length
          ? <ol>{data.sources.map((source) => <li key={source.id} id={`export-source-${source.id}`}><a href={source.url}>{source.title}</a><span className="export-url">{source.url}</span></li>)}</ol>
          : <p className="export-muted">Aún no hay fuentes guardadas.</p>;
      case 'assumptions':
        return <ul>{(data.assumptions ?? []).map((item, index) => <li key={`a-${index}`}>{item}</li>)}</ul>;
      case 'constraints':
        return <ul>{(data.constraints ?? []).map((item, index) => <li key={`c-${index}`}>{item}</li>)}</ul>;
      case 'rtm':
        return data.requirements.length ? (
          <div className="export-table-wrap">
            <table className="export-rtm-table">
              <thead>
                <tr><th>ID</th><th>Tipo</th><th>Requisito</th>{!noPriority && <th>Prioridad</th>}<th>Verificación</th><th>Fuente</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {data.requirements.map((req) => {
                  const flex = formatFlexiblePriority(prioritizationMethod, req.priorityData, req.priority, req.priorityRationale);
                  const missing = requirementMissing(req, context);
                  return (
                    <tr key={req.id}>
                      <td className="export-nowrap"><strong>{displayRequirementId(req.codeNumber)}</strong></td>
                      <td className="export-nowrap">{requirementKindShortLabel((req.kind || 'functional') as RequirementKind)}</td>
                      <td>{req.statement}</td>
                      {!noPriority && <td className="export-nowrap">{flex ? flex.short : 'Sin priorizar'}</td>}
                      <td className="export-nowrap">{verificationMethodLabel(req.verificationMethod)}</td>
                      <td>{req.sourceTitle ?? '—'}</td>
                      <td>{missing.length ? <span className="export-missing">{reportRequirementState(req, context)}</span> : lifecycleStateLabel(req.lifecycleState)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="export-muted">Aún no hay requisitos guardados.</p>;
      case 'functional':
      case 'nonFunctional':
      case 'backlog':
      case 'allRequirements': {
        const list = blockRequirements(key, data);
        return (
          <>
            {key === 'backlog' && <p className="export-muted">{backlogOrderNote(data)}</p>}
            {list.length ? list.map(renderRequirementCard) : (
              <p className="export-muted">
                {key === 'nonFunctional' ? 'No hay requisitos no funcionales registrados.' : key === 'functional' ? 'No hay requisitos funcionales registrados.' : 'Aún no hay requisitos guardados.'}
              </p>
            )}
          </>
        );
      }
      case 'verification':
        return (
          <div className="export-table-wrap">
            <table className="export-subtable export-wide-table">
              <thead><tr><th>ID</th><th>Método de verificación</th><th>Criterio</th><th>Estado</th></tr></thead>
              <tbody>
                {data.requirements.map((req) => (
                  <tr key={req.id}>
                    <td className="export-nowrap"><strong>{displayRequirementId(req.codeNumber)}</strong></td>
                    <td className="export-nowrap">{verificationMethodLabel(req.verificationMethod)}</td>
                    <td>{req.acceptanceCriterion || <span className="export-missing">Falta definir</span>}</td>
                    <td className="export-nowrap">{lifecycleStateLabel(req.lifecycleState)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case 'specSheet':
        return (
          <div className="export-table-wrap">
            <table className="export-subtable export-wide-table">
              <thead><tr><th>Requisito</th><th>Parámetro</th><th>Valor</th><th>Unidad</th></tr></thead>
              <tbody>
                {specSheetRows(data).map((row, idx) => (
                  <tr key={`${row.code}-${idx}`}><td className="export-nowrap"><strong>{row.code}</strong></td><td>{row.label}</td><td><strong>{row.value}</strong></td><td>{row.unit}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case 'checklistSummary':
        return checklistGroups(data).map((group) => (
          <div key={group.code} className="export-subblock">
            <h4>{group.code} ({group.items.filter((i) => i.checked).length}/{group.items.length})</h4>
            <ul className="export-checklist-list">
              {group.items.map((item) => <li key={item.id}><span aria-hidden="true">{item.checked ? '☑' : '☐'}</span> <span>{item.text}</span></li>)}
            </ul>
          </div>
        ));
      case 'definitionOfDone':
        return gov.definitionOfDone?.length
          ? <ul className="export-checklist-list">{gov.definitionOfDone.map((item, idx) => <li key={`dod-${idx}`}><span aria-hidden="true">☐</span> <span>{item}</span></li>)}</ul>
          : <p className="export-muted">Aún no definida. Agrégala en Gobernanza → Objetivos.</p>;
      case 'outOfScope':
        return (
          <ul>
            {outOfScopeRequirements(data).map((req) => {
              const rationale = currentPriorityData(req, prioritizationMethod)?.rationale;
              return <li key={req.id}><strong>{displayRequirementId(req.codeNumber)}:</strong> {req.statement}{rationale ? ` — ${rationale}` : ''}</li>;
            })}
          </ul>
        );
      case 'risks':
        return (
          <div className="export-table-wrap">
            <table className="export-subtable export-wide-table">
              <thead><tr><th>Riesgo</th><th>Probabilidad</th><th>Impacto</th><th>Nivel</th><th>Plan de mitigación</th><th>Responsable</th></tr></thead>
              <tbody>
                {(gov.risks ?? []).map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.title}</strong></td>
                    <td className="export-nowrap">{RISK_SCALE_LABELS[r.probability]}</td>
                    <td className="export-nowrap">{RISK_SCALE_LABELS[r.impact]}</td>
                    <td className="export-nowrap"><strong>{RISK_SEVERITY_LABELS[computeRiskSeverity(r.probability, r.impact)]}</strong></td>
                    <td>{r.mitigation}</td>
                    <td>{r.owner || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case 'questions': {
        const open = data.questions.filter((q) => q.status === 'open');
        const resolved = data.questions.filter((q) => q.status === 'resolved');
        return (
          <>
            <h4>Preguntas abiertas</h4>
            {open.length ? <ol>{open.map((question) => (
              <li key={question.id} id={questionAnchorId(question.id)}><strong>Pregunta {questionNumbers.get(question.id)}</strong><p>{question.prompt}</p><span className="export-state">Abierta · sin respuesta</span></li>
            ))}</ol> : <p className="export-muted">Ninguna.</p>}
            <h4>Preguntas resueltas</h4>
            {resolved.length ? <ol>{resolved.map((question) => (
              <li key={question.id} id={questionAnchorId(question.id)}><strong>Pregunta {questionNumbers.get(question.id)}</strong><p>{question.prompt}</p><span className="export-state">Resuelta</span><p><strong>Respuesta registrada:</strong> {question.answer}</p></li>
            ))}</ol> : <p className="export-muted">Ninguna.</p>}
          </>
        );
      }
      case 'versions':
        return (
          <div className="export-table-wrap">
            <table className="export-subtable export-wide-table">
              <thead><tr><th>Versión</th><th>Fecha</th><th>Autor</th><th>Estado</th><th>Resumen de cambios</th></tr></thead>
              <tbody>
                {(gov.versions ?? []).map((v) => (
                  <tr key={v.id}><td className="export-nowrap"><strong>{v.version}</strong></td><td className="export-nowrap">{v.date}</td><td>{v.author}</td><td className="export-nowrap">{VERSION_STATUS_LABELS[v.status]}</td><td>{v.summary}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case 'signoffs':
        return (
          <div className="export-table-wrap">
            <table className="export-subtable export-wide-table">
              <thead><tr><th>Nombre</th><th>Rol / Cargo</th><th>Estado</th><th>Fecha</th><th>Firma</th></tr></thead>
              <tbody>
                {(gov.signoffs ?? []).map((sig) => (
                  <tr key={sig.id}>
                    <td><strong>{sig.name}</strong></td><td>{sig.role}</td><td className="export-nowrap">{APPROVAL_STATUS_LABELS[sig.status]}</td><td className="export-nowrap">{sig.date || '—'}</td>
                    <td className="export-nowrap"><span className="export-signature-line" aria-hidden="true" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case 'annex':
        return (
          <>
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
          </>
        );
    }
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
          {standardOption && (
            <p className="export-structure-note">
              <strong>Estructura de este estándar:</strong> {standardOption.structure}
            </p>
          )}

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
            <a href={`/api/projects/${id}/export?format=json`} download className="secondary-button compact-button">
              <DownloadIcon size={14} />
              <span>Respaldo (.json)</span>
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
              <strong>{notReadyCount}</strong> {notReadyCount === 1 ? 'requisito con datos pendientes' : 'requisitos con datos pendientes'} según {getMethodologyProfile(context.methodology).name}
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
            <div><dt>Metodología</dt><dd>{getMethodologyProfile(context.methodology).name}</dd></div>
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
                  <td>{functionalCount}</td>
                  <td>{report.requirements.length - functionalCount}</td>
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

        {sections.map((section) => (
          <section key={section.number} className="export-section" aria-labelledby={`export-section-${section.number}`}>
            <h2 id={`export-section-${section.number}`}>{section.number}. {section.title}</h2>
            {section.blocks.map((block) => (
              <div key={block.key} className="export-block">
                {block.title && <h3>{block.title}</h3>}
                {renderBlock(block.key)}
              </div>
            ))}
          </section>
        ))}

        <footer className="export-footer">Este informe refleja los datos guardados. Los requisitos no representan aprobación ni conformidad formal con un estándar.</footer>
      </article>
    </main>
  );
}
