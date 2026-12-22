import {
  APPROVAL_STATUS_LABELS,
  computeRiskSeverity,
  DEPENDENCY_RELATION_LABELS,
  lifecycleStateLabel,
  RISK_SCALE_LABELS,
  RISK_SEVERITY_LABELS,
  STAKEHOLDER_LEVEL_LABELS,
  VERSION_STATUS_LABELS,
  type ProjectGovernanceData,
  type RequirementDependency,
} from './governance.ts';
import type {
  RequirementChecklistItem,
  RequirementCustomTable,
  RequirementMeasurement,
} from './schema.ts';
import { getMethodologyProfile, requirementMissing, type ReadinessContext } from './methodology.ts';
import {
  currentPriorityData,
  formatFlexiblePriority,
  getPrioritizationMeta,
  sortByPriority,
  type FlexiblePriorityData,
  type PrioritizationMethod,
  type ProjectEnabledTools,
  type ProjectGlossaryTerm,
  type ProjectMethodology,
} from './templates.ts';
import type { CriterionReviewState, NfrCategory, RequirementKind, RequirementPriorityCategory, VerificationMethod } from './web.ts';

export type ExportStandard = 'iso29148' | 'ieee830' | 'agile' | 'volere' | 'technical_sheet' | 'none';

export function parseExportStandard(value: string | null | undefined, fallback: ExportStandard = 'iso29148'): ExportStandard {
  if (value === 'iso29148' || value === 'ieee830' || value === 'agile' || value === 'volere' || value === 'technical_sheet' || value === 'none') {
    return value;
  }
  return fallback;
}

export function exportStandardLabel(standard: ExportStandard): string {
  if (standard === 'ieee830') return 'IEEE 830 (Clásico universitario)';
  if (standard === 'agile') return 'Ágil / Scrum (Backlog y BDD)';
  if (standard === 'volere') return 'Volere (Fit Criteria y Negocio)';
  if (standard === 'technical_sheet') return 'Ficha técnica multidisciplinaria (Planos y Medidas)';
  if (standard === 'none') return 'Documento libre (sin estándar)';
  return 'ISO/IEC/IEEE 29148:2018 (Estándar vigente)';
}

const nfrCategoryLabels: Record<NfrCategory, string> = {
  functional_suitability: 'Adecuación funcional',
  performance: 'Eficiencia de rendimiento',
  compatibility: 'Compatibilidad',
  interaction: 'Capacidad de interacción (Usabilidad)',
  usability: 'Capacidad de interacción (Usabilidad)',
  reliability: 'Fiabilidad y disponibilidad',
  security: 'Seguridad informática (IT Security)',
  maintainability: 'Mantenibilidad',
  flexibility: 'Flexibilidad y escalabilidad',
  safety: 'Seguridad física / Operativa (Safety)',
};

export function nfrCategoryLabel(category: string | null | undefined): string | undefined {
  if (!category) return undefined;
  return nfrCategoryLabels[category as NfrCategory];
}

const verificationMethodLabels: Record<VerificationMethod, string> = {
  test: 'Prueba (Test)',
  inspection: 'Inspección',
  demonstration: 'Demostración',
  analysis: 'Análisis',
};

export function verificationMethodLabel(method: string | null | undefined): string {
  if (!method) return 'Sin definir';
  return verificationMethodLabels[method as VerificationMethod] ?? 'Sin definir';
}

export function displayRequirementId(id: number): string {
  return `REQ-${String(id).padStart(3, '0')}`;
}

export function requirementKindLabel(kind: RequirementKind): string {
  return kind === 'non_functional' ? 'No funcional (NFR)' : 'Funcional (FR)';
}

export function requirementKindShortLabel(kind: RequirementKind): string {
  return kind === 'non_functional' ? 'NFR' : 'FR';
}

/** Joins a list in Spanish: "a", "a y b", "a, b y c". */
function joinSpanish(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}

/**
 * One state per requirement: its lifecycle stage, plus what the methodology still needs.
 * Replaces the old separate "completeness" status that contradicted the lifecycle.
 */
export function requirementStateLabel(lifecycleState: string | null | undefined, missing: readonly string[]): string {
  const stage = lifecycleStateLabel(lifecycleState);
  return missing.length ? `${stage} · falta ${joinSpanish(missing)}` : stage;
}

export function missingLabel(missing: readonly string[]): string {
  return missing.length ? `Falta ${joinSpanish(missing)}` : 'Listo';
}

const priorityLabels: Record<RequirementPriorityCategory, string> = {
  must: 'Must · imprescindible para la entrega',
  should: 'Should · importante, con alternativa temporal',
  could: 'Could · aporta valor si hay capacidad',
  wont: "Won't · no en esta entrega",
};

export function priorityLabel(priority?: { category: RequirementPriorityCategory; rationale: string }): string {
  return priority ? priorityLabels[priority.category] : 'Sin priorizar';
}

const reviewLabels: Record<CriterionReviewState, string> = {
  not_requested: 'Sin revisión solicitada',
  pending: 'Pendiente de revisión',
  reviewed: 'Criterio revisado explícitamente',
};

export function reviewStateLabel(state: CriterionReviewState): string {
  return reviewLabels[state];
}

export function questionAnchorId(id: string): string {
  return `export-question-${id}`;
}

export interface ExportReportData {
  readonly id: string;
  readonly name: string;
  readonly problem: string | null;
  readonly methodology?: string | null;
  readonly enabledTools?: ProjectEnabledTools | null;
  readonly assumptions?: readonly string[] | null;
  readonly constraints?: readonly string[] | null;
  readonly prioritizationMethod?: string | null;
  readonly glossary?: readonly ProjectGlossaryTerm[] | null;
  readonly governance?: ProjectGovernanceData | null;
  readonly sources: readonly { id: string; title: string; url: string }[];
  readonly questions: readonly {
    id: string;
    prompt: string;
    status: string;
    answer: string | null;
    resolvedAt: Date | null;
  }[];
  readonly requirements: readonly {
    id: number;
    codeNumber?: number;
    statement: string;
    kind: string;
    nfrCategory?: string | null;
    verificationMethod?: string | null;
    sourceId: string | null;
    sourceTitle: string | null;
    sourceUrl: string | null;
    acceptanceCriterion: string | null;
    criterionReviewState: string;
    criterionReviewRevision: number;
    priority: string | null;
    priorityRationale: string | null;
    priorityData?: FlexiblePriorityData | null;
    lifecycleState?: string | null;
    objectiveId?: string | null;
    dependencies?: readonly RequirementDependency[] | null;
    measurements?: readonly RequirementMeasurement[] | null;
    checklist?: readonly RequirementChecklistItem[] | null;
    customTables?: readonly RequirementCustomTable[] | null;
    questionLinks: readonly { id: string; prompt: string; status: string }[];
  }[];
  readonly attachments?: readonly {
    id: string;
    requirementId: number | null;
    title: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
  }[];
}

export function projectSlug(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'proyecto';
}

function csvCell(value: string): string {
  // Prefix cells spreadsheet apps would evaluate as formulas (CSV injection).
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  const safe = neutralized.replaceAll('"', '""');
  return /[",\r\n]/.test(safe) ? `"${safe}"` : safe;
}

type ReportRequirement = ExportReportData['requirements'][number];

export function reportContext(report: ExportReportData): ReadinessContext {
  return {
    methodology: (report.methodology || 'hybrid') as ProjectMethodology,
    prioritizationMethod: (report.prioritizationMethod || 'moscow') as PrioritizationMethod,
    enabledTools: report.enabledTools ?? null,
  };
}

export function reportRequirementState(req: ReportRequirement, context: ReadinessContext): string {
  return requirementStateLabel(req.lifecycleState, requirementMissing(req, context));
}

/** Won't only exists in MoSCoW: those requirements are listed as out of this delivery. */
export function outOfScopeRequirements<T extends ExportReportData>(report: T): T['requirements'][number][] {
  const method = reportContext(report).prioritizationMethod;
  if (method !== 'moscow') return [];
  return report.requirements.filter((r) => currentPriorityData(r, method)?.value === 'wont');
}

export function criterionLabelFor(standard: ExportStandard, report: ExportReportData): string {
  if (standard === 'volere') return 'Fit Criterion (criterio de ajuste)';
  if (standard === 'agile') return 'Criterios de aceptación (Dado / Cuando / Entonces)';
  return getMethodologyProfile(report.methodology).criterionLabel;
}

export function rationaleLabelFor(standard: ExportStandard): string {
  return standard === 'volere' ? 'Justificación (Rationale)' : 'Justificación';
}

export function goalLabelFor(standard: ExportStandard, report: ExportReportData): string {
  if (standard === 'agile') return 'Product Goal';
  if (standard === 'volere') return 'Propósito del proyecto';
  return getMethodologyProfile(report.methodology).goalLabel;
}

export type ReportBlockKey =
  | 'purpose'
  | 'scope'
  | 'stakeholders'
  | 'definitions'
  | 'references'
  | 'assumptions'
  | 'constraints'
  | 'rtm'
  | 'functional'
  | 'nonFunctional'
  | 'backlog'
  | 'allRequirements'
  | 'verification'
  | 'specSheet'
  | 'checklistSummary'
  | 'definitionOfDone'
  | 'outOfScope'
  | 'risks'
  | 'questions'
  | 'versions'
  | 'signoffs'
  | 'annex';

export interface ReportBlock {
  readonly key: ReportBlockKey;
  readonly title?: string;
}

export interface ReportSection {
  readonly title: string;
  readonly blocks: readonly ReportBlock[];
}

const b = (key: ReportBlockKey, title?: string): ReportBlock => (title ? { key, title } : { key });

/** The real structure of each deliverable standard: same data, different document. */
const REPORT_OUTLINES: Record<ExportStandard, readonly ReportSection[]> = {
  iso29148: [
    { title: 'Propósito y alcance', blocks: [b('purpose'), b('scope', 'Alcance')] },
    { title: 'Interesados (stakeholders)', blocks: [b('stakeholders')] },
    { title: 'Definiciones y referencias', blocks: [b('definitions', 'Definiciones'), b('references', 'Referencias')] },
    { title: 'Supuestos y restricciones', blocks: [b('assumptions', 'Supuestos'), b('constraints', 'Restricciones')] },
    { title: 'Matriz de trazabilidad (RTM)', blocks: [b('rtm')] },
    { title: 'Requisitos funcionales (FR)', blocks: [b('functional')] },
    { title: 'Requisitos no funcionales (NFR)', blocks: [b('nonFunctional')] },
    { title: 'Verificación', blocks: [b('verification')] },
    { title: "Fuera de alcance en esta entrega (Won't)", blocks: [b('outOfScope')] },
    { title: 'Riesgos', blocks: [b('risks')] },
    { title: 'Preguntas', blocks: [b('questions')] },
    { title: 'Control de versiones y aprobación', blocks: [b('versions', 'Versiones'), b('signoffs', 'Firmas')] },
    { title: 'Anexos', blocks: [b('annex')] },
  ],
  ieee830: [
    {
      title: 'Introducción',
      blocks: [
        b('purpose', '1.1 Propósito'),
        b('scope', '1.2 Alcance'),
        b('definitions', '1.3 Definiciones, acrónimos y abreviaturas'),
        b('references', '1.4 Referencias'),
      ],
    },
    {
      title: 'Descripción general',
      blocks: [
        b('stakeholders', '2.1 Características de los usuarios'),
        b('constraints', '2.2 Restricciones'),
        b('assumptions', '2.3 Suposiciones y dependencias'),
      ],
    },
    {
      title: 'Requisitos específicos',
      blocks: [
        b('functional', '3.1 Requisitos funcionales'),
        b('nonFunctional', '3.2 Requisitos no funcionales'),
        b('rtm', '3.3 Matriz de trazabilidad'),
      ],
    },
    {
      title: 'Apéndices',
      blocks: [
        b('outOfScope', "Fuera de alcance (Won't)"),
        b('risks', 'Riesgos'),
        b('questions', 'Preguntas'),
        b('versions', 'Control de versiones'),
        b('signoffs', 'Aprobación y firmas'),
        b('annex', 'Planos y archivos'),
      ],
    },
  ],
  agile: [
    { title: 'Product Goal', blocks: [b('purpose'), b('scope', 'Alcance')] },
    { title: 'Interesados', blocks: [b('stakeholders')] },
    { title: 'Product Backlog', blocks: [b('backlog')] },
    { title: 'Definition of Done', blocks: [b('definitionOfDone')] },
    { title: "Fuera de este incremento (Won't)", blocks: [b('outOfScope')] },
    { title: 'Riesgos e impedimentos', blocks: [b('risks')] },
    { title: 'Preguntas abiertas y resueltas', blocks: [b('questions')] },
    { title: 'Anexos', blocks: [b('definitions', 'Glosario'), b('references', 'Referencias'), b('annex', 'Planos y archivos')] },
  ],
  volere: [
    { title: 'Propósito del proyecto', blocks: [b('purpose')] },
    { title: 'Interesados (clientes, usuarios y otros)', blocks: [b('stakeholders')] },
    { title: 'Restricciones obligatorias', blocks: [b('constraints')] },
    { title: 'Convenciones y definiciones', blocks: [b('definitions')] },
    { title: 'Hechos relevantes y supuestos', blocks: [b('assumptions')] },
    { title: 'Alcance del trabajo', blocks: [b('scope')] },
    { title: 'Requisitos funcionales', blocks: [b('functional')] },
    { title: 'Requisitos no funcionales', blocks: [b('nonFunctional')] },
    { title: 'Riesgos', blocks: [b('risks')] },
    { title: 'Asuntos abiertos', blocks: [b('questions')] },
    { title: "Ideas para después (Won't)", blocks: [b('outOfScope')] },
    { title: 'Referencias y versiones', blocks: [b('references', 'Referencias'), b('versions', 'Versiones'), b('signoffs', 'Firmas'), b('annex', 'Planos y archivos')] },
  ],
  technical_sheet: [
    { title: 'Datos del proyecto', blocks: [b('purpose'), b('stakeholders', 'Responsables e interesados'), b('scope', 'Alcance')] },
    { title: 'Cuadro de especificaciones', blocks: [b('specSheet')] },
    { title: 'Checklist de verificación', blocks: [b('checklistSummary')] },
    { title: 'Detalle por requisito', blocks: [b('allRequirements')] },
    { title: 'Riesgos', blocks: [b('risks')] },
    { title: 'Planos y archivos', blocks: [b('annex')] },
    { title: 'Pendientes', blocks: [b('questions')] },
    { title: 'Referencias, glosario y firmas', blocks: [b('references', 'Referencias'), b('definitions', 'Glosario'), b('versions', 'Versiones'), b('signoffs', 'Firmas')] },
  ],
  none: [
    { title: 'Contexto', blocks: [b('purpose'), b('stakeholders', 'Personas e interesados')] },
    { title: 'Requisitos', blocks: [b('allRequirements')] },
    { title: 'Preguntas', blocks: [b('questions')] },
    { title: 'Anexos', blocks: [b('definitions', 'Glosario'), b('references', 'Fuentes'), b('risks', 'Riesgos'), b('annex', 'Planos y archivos')] },
  ],
};

export function specSheetRows(report: ExportReportData) {
  return report.requirements.flatMap((req) =>
    (req.measurements ?? []).map((m) => ({ code: displayRequirementId(req.codeNumber ?? req.id), label: m.label, value: m.value, unit: m.unit || '—' })),
  );
}

export function checklistGroups(report: ExportReportData) {
  return report.requirements
    .filter((req) => req.checklist?.length)
    .map((req) => ({ code: displayRequirementId(req.codeNumber ?? req.id), statement: req.statement, items: req.checklist ?? [] }));
}

function blockHasContent(key: ReportBlockKey, report: ExportReportData): boolean {
  const gov = report.governance ?? {};
  switch (key) {
    case 'scope': return Boolean(gov.inScope?.length || gov.outOfScope?.length);
    case 'definitions': return Boolean(report.glossary?.length);
    case 'assumptions': return Boolean(report.assumptions?.length);
    case 'constraints': return Boolean(report.constraints?.length);
    case 'verification': return report.requirements.length > 0;
    case 'specSheet': return specSheetRows(report).length > 0;
    case 'checklistSummary': return checklistGroups(report).length > 0;
    case 'outOfScope': return outOfScopeRequirements(report).length > 0;
    case 'risks': return Boolean(gov.risks?.length);
    case 'versions': return Boolean(gov.versions?.length);
    case 'signoffs': return Boolean(gov.signoffs?.length);
    case 'annex': return (report.attachments ?? []).some((att) => att.requirementId === null);
    default: return true; // Core blocks always appear, with a placeholder when empty.
  }
}

/** Numbered sections for a standard, skipping sections whose blocks have nothing to show. */
export function reportSections(report: ExportReportData, standard: ExportStandard): (ReportSection & { readonly number: number })[] {
  const sections: (ReportSection & { readonly number: number })[] = [];
  for (const section of REPORT_OUTLINES[standard]) {
    const blocks = section.blocks.filter((block) => blockHasContent(block.key, report));
    if (blocks.length) sections.push({ title: section.title, blocks, number: sections.length + 1 });
  }
  return sections;
}

/** Requirements a block lists, in the order that standard presents them. */
export function blockRequirements<T extends ExportReportData>(key: ReportBlockKey, report: T): T['requirements'][number][] {
  if (key === 'functional') return report.requirements.filter((r) => (r.kind || 'functional') !== 'non_functional');
  if (key === 'nonFunctional') return report.requirements.filter((r) => r.kind === 'non_functional');
  if (key === 'backlog') return sortByPriority(report.requirements, reportContext(report).prioritizationMethod);
  return [...report.requirements];
}

export function backlogOrderNote(report: ExportReportData): string {
  const method = reportContext(report).prioritizationMethod;
  return method === 'none'
    ? 'Ordenado por identificador (el proyecto no usa priorización).'
    : `Ordenado por prioridad (${getPrioritizationMeta(method).shortLabel}); lo no priorizado va al final.`;
}

export function buildTraceabilityCsv(report: ExportReportData): string {
  const context = reportContext(report);
  const noPriority = context.prioritizationMethod === 'none';
  const priorityHeader = context.prioritizationMethod === 'moscow' ? 'Prioridad MoSCoW' : 'Prioridad';
  const header = [
    'ID',
    'Tipo',
    'Enunciado',
    'Categoría ISO 25010',
    'Estado',
    'Faltantes',
    ...(noPriority ? [] : [priorityHeader, 'Justificación']),
    'Método de verificación',
    'Fuente',
    'URL de fuente',
    'Criterio de aceptación',
    'Revisión de criterio',
    'Preguntas vinculadas',
  ];

  const rows = report.requirements.map((req) => {
    const kind = (req.kind || 'functional') as RequirementKind;
    const flex = formatFlexiblePriority(context.prioritizationMethod, req.priorityData, req.priority, req.priorityRationale);
    const missing = requirementMissing(req, context);
    const questionsText = req.questionLinks
      .map((q) => `${q.prompt} (${q.status === 'open' ? 'abierta' : 'resuelta'})`)
      .join(' | ');
    return [
      displayRequirementId(req.codeNumber ?? req.id),
      requirementKindLabel(kind),
      req.statement,
      kind === 'non_functional' ? (nfrCategoryLabel(req.nfrCategory) ?? '') : '',
      lifecycleStateLabel(req.lifecycleState),
      missing.length ? joinSpanish(missing) : '',
      ...(noPriority ? [] : [flex ? flex.label : 'Sin priorizar', flex?.rationale ?? '']),
      verificationMethodLabel(req.verificationMethod),
      req.sourceTitle ?? '',
      req.sourceUrl ?? '',
      req.acceptanceCriterion ?? '',
      reviewStateLabel(req.criterionReviewState as CriterionReviewState),
      questionsText,
    ].map(csvCell).join(',');
  });

  return `\uFEFF${[header.map(csvCell).join(','), ...rows].join('\r\n')}\r\n`;
}

const cell = (value: string) => value.replaceAll('|', '\\|').replaceAll('\n', ' ');

export function buildMarkdownReport(report: ExportReportData, standard: ExportStandard = 'iso29148'): string {
  const context = reportContext(report);
  const noPriority = context.prioritizationMethod === 'none';
  const gov = report.governance ?? {};
  const lines: string[] = [
    `# ${report.name}`,
    '',
    `> **Plantilla:** ${exportStandardLabel(standard)}  `,
    `> **Metodología:** ${getMethodologyProfile(context.methodology).name}${noPriority ? '' : ` · **Priorización:** ${getPrioritizationMeta(context.prioritizationMethod).shortLabel}`}  `,
    '> Especificación generada desde Requisia a partir de los datos guardados del proyecto.',
    ...(standard === 'ieee830'
      ? ['', '> _Nota: IEEE 830-1998 fue sustituido oficialmente por ISO/IEC/IEEE 29148:2018; esta vista conserva la estructura clásica para entregas académicas que aún la solicitan._']
      : []),
    '',
  ];

  function pushRequirement(req: ReportRequirement) {
    const kind = (req.kind || 'functional') as RequirementKind;
    const flex = formatFlexiblePriority(context.prioritizationMethod, req.priorityData, req.priority, req.priorityRationale);
    const nfrLabel = nfrCategoryLabel(req.nfrCategory);
    const linkedObjective = req.objectiveId ? gov.objectives?.find((o) => o.id === req.objectiveId) : undefined;
    const reqAttachments = (report.attachments ?? []).filter((att) => att.requirementId === req.id);
    const technical: string[] = [];
    if (req.measurements?.length) {
      technical.push('**Medidas y parámetros**', '', '| Parámetro | Valor | Unidad |', '|---|---|---|',
        ...req.measurements.map((m) => `| ${cell(m.label)} | ${cell(m.value)} | ${cell(m.unit || '—')} |`), '');
    }
    if (req.checklist?.length) {
      technical.push('**Checklist**', '', ...req.checklist.map((item) => `- [${item.checked ? 'x' : ' '}] ${item.text}`), '');
    }
    for (const table of req.customTables ?? []) {
      technical.push(`**${table.title}**`, '', `| ${table.columns.map(cell).join(' | ')} |`, `|${table.columns.map(() => '---').join('|')}|`,
        ...table.rows.map((row) => `| ${row.map((value) => cell(value || '—')).join(' | ')} |`), '');
    }
    if (reqAttachments.length) {
      technical.push('**Planos y archivos adjuntos**', '', ...reqAttachments.map((att) => `- **${att.title}** (\`${att.fileName}\`)`), '');
    }

    lines.push(
      `#### ${displayRequirementId(req.codeNumber ?? req.id)} · ${requirementKindShortLabel(kind)}${nfrLabel ? ` · ${nfrLabel}` : ''}`,
      '',
      req.statement,
      '',
    );
    // The technical sheet leads with measurements and checklists; other standards lead with the fields.
    if (standard === 'technical_sheet') lines.push(...technical);
    lines.push(
      `- **Estado:** ${reportRequirementState(req, context)}`,
      ...(linkedObjective ? [`- **Objetivo vinculado:** ${linkedObjective.code} · ${linkedObjective.title}`] : []),
      `- **Tipo:** ${requirementKindLabel(kind)}${nfrLabel ? ` (${nfrLabel})` : ''}`,
      `- **Método de verificación:** ${verificationMethodLabel(req.verificationMethod)}`,
      ...(noPriority ? [] : [`- **Prioridad:** ${flex ? flex.label : 'Sin priorizar'}`]),
      ...(!noPriority && flex?.rationale ? [`- **${rationaleLabelFor(standard)}:** ${flex.rationale}`] : []),
      ...(req.dependencies?.length
        ? [`- **Dependencias / Conflictos:** ${req.dependencies.map((dep) => {
          const target = report.requirements.find((r) => r.id === dep.targetRequirementId);
          return `${DEPENDENCY_RELATION_LABELS[dep.relation]} ${displayRequirementId(target?.codeNumber ?? dep.targetRequirementId)}${dep.note ? ` (${dep.note})` : ''}`;
        }).join('; ')}`]
        : []),
      `- **Fuente:** ${req.sourceTitle && req.sourceUrl ? `[${req.sourceTitle}](${req.sourceUrl})` : 'Sin fuente registrada'}`,
      `- **${criterionLabelFor(standard, report)}:** ${req.acceptanceCriterion || 'Falta definir el criterio'}`,
      ...(req.criterionReviewState !== 'not_requested'
        ? [`- **Revisión del criterio:** ${reviewStateLabel(req.criterionReviewState as CriterionReviewState)}`]
        : []),
      ...(req.questionLinks.length
        ? [`- **Preguntas vinculadas:** ${req.questionLinks.map((q) => `${q.prompt} (${q.status === 'open' ? 'abierta' : 'resuelta'})`).join('; ')}`]
        : []),
      '',
    );
    if (standard !== 'technical_sheet') lines.push(...technical);
  }

  function pushBlock(key: ReportBlockKey) {
    switch (key) {
      case 'purpose':
        lines.push('**Problema**', '', report.problem || '_Aún no definido._', '');
        if (gov.generalObjective) lines.push(`**${goalLabelFor(standard, report)}**`, '', gov.generalObjective, '');
        if (gov.objectives?.length) lines.push('**Objetivos específicos**', '', ...gov.objectives.map((o) => `- **${o.code}:** ${o.title}`), '');
        return;
      case 'scope':
        if (gov.inScope?.length) lines.push('**Dentro de alcance**', '', ...gov.inScope.map((item) => `- ${item}`), '');
        if (gov.outOfScope?.length) lines.push('**Fuera de alcance**', '', ...gov.outOfScope.map((item) => `- ${item}`), '');
        return;
      case 'stakeholders':
        if (!gov.stakeholders?.length) { lines.push('_Aún no definido._', ''); return; }
        lines.push('| Interesado | Rol | Nivel de decisión | Interés |', '|---|---|---|---|',
          ...gov.stakeholders.map((s) => `| **${cell(s.name)}** | ${cell(s.role || '—')} | ${STAKEHOLDER_LEVEL_LABELS[s.decisionLevel]} | ${cell(s.interest || '—')} |`), '');
        return;
      case 'definitions':
        lines.push('| Término | Definición |', '|---|---|',
          ...(report.glossary ?? []).map((entry) => `| **${cell(entry.term)}** | ${cell(entry.definition)} |`), '');
        return;
      case 'references':
        lines.push(...(report.sources.length ? report.sources.map((source) => `- [${source.title}](${source.url})`) : ['_Aún no hay fuentes guardadas._']), '');
        return;
      case 'assumptions':
        lines.push(...(report.assumptions ?? []).map((item) => `- ${item}`), '');
        return;
      case 'constraints':
        lines.push(...(report.constraints ?? []).map((item) => `- ${item}`), '');
        return;
      case 'rtm':
        if (!report.requirements.length) { lines.push('_Aún no hay requisitos guardados._', ''); return; }
        lines.push(
          noPriority ? '| ID | Tipo | Requisito | Verificación | Fuente | Estado |' : '| ID | Tipo | Requisito | Prioridad | Verificación | Fuente | Estado |',
          noPriority ? '|---|---|---|---|---|---|' : '|---|---|---|---|---|---|---|',
          ...report.requirements.map((req) => {
            const flex = formatFlexiblePriority(context.prioritizationMethod, req.priorityData, req.priority, req.priorityRationale);
            return `| ${displayRequirementId(req.codeNumber ?? req.id)} | ${requirementKindShortLabel((req.kind || 'functional') as RequirementKind)} | ${cell(req.statement)} |${noPriority ? '' : ` ${flex ? flex.short : 'Sin priorizar'} |`} ${verificationMethodLabel(req.verificationMethod)} | ${cell(req.sourceTitle ?? '—')} | ${reportRequirementState(req, context)} |`;
          }),
          '',
        );
        return;
      case 'functional':
      case 'nonFunctional':
      case 'backlog':
      case 'allRequirements': {
        const list = blockRequirements(key, report);
        if (key === 'backlog') lines.push(`_${backlogOrderNote(report)}_`, '');
        if (!list.length) {
          lines.push(key === 'nonFunctional' ? '_No hay requisitos no funcionales registrados._' : key === 'functional' ? '_No hay requisitos funcionales registrados._' : '_Aún no hay requisitos guardados._', '');
          return;
        }
        for (const req of list) pushRequirement(req);
        return;
      }
      case 'verification':
        lines.push('| ID | Método de verificación | Criterio | Estado |', '|---|---|---|---|',
          ...report.requirements.map((req) => `| ${displayRequirementId(req.codeNumber ?? req.id)} | ${verificationMethodLabel(req.verificationMethod)} | ${cell(req.acceptanceCriterion || 'Falta definir')} | ${lifecycleStateLabel(req.lifecycleState)} |`), '');
        return;
      case 'specSheet':
        lines.push('| Requisito | Parámetro | Valor | Unidad |', '|---|---|---|---|',
          ...specSheetRows(report).map((row) => `| ${row.code} | ${cell(row.label)} | ${cell(row.value)} | ${cell(row.unit)} |`), '');
        return;
      case 'checklistSummary':
        for (const group of checklistGroups(report)) {
          lines.push(`**${group.code}** (${group.items.filter((i) => i.checked).length}/${group.items.length})`, '',
            ...group.items.map((item) => `- [${item.checked ? 'x' : ' '}] ${item.text}`), '');
        }
        return;
      case 'definitionOfDone':
        lines.push(...(gov.definitionOfDone?.length ? gov.definitionOfDone.map((item) => `- [ ] ${item}`) : ['_Aún no definida._']), '');
        return;
      case 'outOfScope':
        lines.push(...outOfScopeRequirements(report).map((req) => {
          const rationale = currentPriorityData(req, context.prioritizationMethod)?.rationale;
          return `- **${displayRequirementId(req.codeNumber ?? req.id)}:** ${req.statement}${rationale ? ` — ${rationale}` : ''}`;
        }), '');
        return;
      case 'risks':
        lines.push('| Riesgo | Probabilidad | Impacto | Nivel | Mitigación | Responsable |', '|---|---|---|---|---|---|',
          ...(gov.risks ?? []).map((r) => `| **${cell(r.title)}** | ${RISK_SCALE_LABELS[r.probability]} | ${RISK_SCALE_LABELS[r.impact]} | ${RISK_SEVERITY_LABELS[computeRiskSeverity(r.probability, r.impact)]} | ${cell(r.mitigation)} | ${cell(r.owner || '—')} |`), '');
        return;
      case 'questions': {
        const open = report.questions.filter((q) => q.status === 'open');
        const resolved = report.questions.filter((q) => q.status === 'resolved');
        lines.push('**Abiertas**', '', ...(open.length ? open.map((q) => `- [ ] ${q.prompt}`) : ['_Ninguna._']), '');
        lines.push('**Resueltas**', '', ...(resolved.length ? resolved.map((q) => `- [x] **${q.prompt}** — ${q.answer ?? ''}`) : ['_Ninguna._']), '');
        return;
      }
      case 'versions':
        lines.push('| Versión | Fecha | Autor | Estado | Resumen de cambios |', '|---|---|---|---|---|',
          ...(gov.versions ?? []).map((v) => `| ${v.version} | ${v.date} | ${cell(v.author)} | ${VERSION_STATUS_LABELS[v.status]} | ${cell(v.summary)} |`), '');
        return;
      case 'signoffs':
        lines.push('| Nombre | Rol | Estado | Fecha |', '|---|---|---|---|',
          ...(gov.signoffs ?? []).map((sig) => `| ${cell(sig.name)} | ${cell(sig.role)} | ${APPROVAL_STATUS_LABELS[sig.status]} | ${sig.date || '—'} |`), '');
        return;
      case 'annex':
        lines.push(...(report.attachments ?? []).filter((att) => att.requirementId === null).map((att) => `- **${att.title}** (\`${att.fileName}\`)`), '');
        return;
    }
  }

  for (const section of reportSections(report, standard)) {
    lines.push(`## ${section.number}. ${section.title}`, '');
    for (const block of section.blocks) {
      if (block.title) lines.push(`### ${block.title}`, '');
      pushBlock(block.key);
    }
  }

  return lines.join('\n');
}
