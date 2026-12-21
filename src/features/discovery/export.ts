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
import {
  formatFlexiblePriority,
  type FlexiblePriorityData,
  type PrioritizationMethod,
  type ProjectGlossaryTerm,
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
  if (standard === 'agile') return 'Ágil / Scrum (Backlog, INVEST y BDD)';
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

export function requirementCompletenessLabel(input: { hasSource: boolean; hasCriterion: boolean }): string {
  const missing = [
    ...(!input.hasSource ? ['fuente'] : []),
    ...(!input.hasCriterion ? ['criterio de aceptación'] : []),
  ];
  return missing.length
    ? `Borrador incompleto: falta ${missing.join(' y ')}`
    : 'Campos registrados · no implica aprobación';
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
  readonly affectedPeople: readonly string[] | null;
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

export function buildTraceabilityCsv(report: ExportReportData): string {
  const noPriority = report.prioritizationMethod === 'none';
  const priorityHeader = report.prioritizationMethod && report.prioritizationMethod !== 'moscow'
    ? 'Prioridad'
    : 'Prioridad MoSCoW';
  const header = [
    'ID',
    'Tipo',
    'Enunciado',
    'Estado',
    ...(noPriority ? [] : [priorityHeader, 'Justificación']),
    'Fuente',
    'URL de fuente',
    'Criterio de aceptación',
    'Revisión de criterio',
    'Preguntas vinculadas',
  ];

  const rows = report.requirements.map((req) => {
    const kind = (req.kind || 'functional') as RequirementKind;
    const priority = req.priority
      ? { category: req.priority as RequirementPriorityCategory, rationale: req.priorityRationale ?? '' }
      : undefined;
    const flex = formatFlexiblePriority(
      (report.prioritizationMethod || 'moscow') as PrioritizationMethod,
      req.priorityData,
      req.priority,
      req.priorityRationale,
    );
    const questionsText = req.questionLinks
      .map((q) => `${q.prompt} (${q.status === 'open' ? 'abierta' : 'resuelta'})`)
      .join(' | ');
    return [
      displayRequirementId(req.codeNumber ?? req.id),
      requirementKindLabel(kind),
      req.statement,
      requirementCompletenessLabel({ hasSource: Boolean(req.sourceId), hasCriterion: Boolean(req.acceptanceCriterion) }),
      ...(noPriority ? [] : [flex ? flex.label : priorityLabel(priority), flex?.rationale ?? req.priorityRationale ?? '']),
      req.sourceTitle ?? '',
      req.sourceUrl ?? '',
      req.acceptanceCriterion ?? '',
      reviewStateLabel(req.criterionReviewState as CriterionReviewState),
      questionsText,
    ].map(csvCell).join(',');
  });

  return `\uFEFF${[header.map(csvCell).join(','), ...rows].join('\r\n')}\r\n`;
}

export function buildMarkdownReport(report: ExportReportData, standard: ExportStandard = 'iso29148'): string {
  const standardTitle = exportStandardLabel(standard);
  const functionalReqs = report.requirements.filter((r) => (r.kind || 'functional') !== 'non_functional');
  const nonFunctionalReqs = report.requirements.filter((r) => r.kind === 'non_functional');
  const noPriority = report.prioritizationMethod === 'none';
  const outOfScope = noPriority ? [] : report.requirements.filter((r) => r.priority === 'wont');

  const lines: string[] = [
    `# ${report.name}`,
    '',
    `> **Plantilla:** ${standardTitle}  `,
    '> Especificación generada desde Requisia a partir de los datos guardados del proyecto.',
    ...(standard === 'ieee830'
      ? ['', '> _Nota: IEEE 830-1998 fue sustituido oficialmente por ISO/IEC/IEEE 29148:2018; esta vista conserva la estructura clásica para entregas académicas que aún la solicitan._']
      : []),
    '',
    standard === 'ieee830' ? '## 1. Introducción y descripción general' : '## 1. Propósito, contexto y actores',
    '',
    '### Problema',
    report.problem || '_Aún no definido._',
    '',
    '### Personas afectadas (Stakeholders)',
    ...(report.affectedPeople?.length
      ? report.affectedPeople.map((person) => `- ${person}`)
      : ['_Aún no definido._']),
    ...(report.assumptions?.length
      ? ['', '### Supuestos', ...report.assumptions.map((item) => `- ${item}`)]
      : []),
    ...(report.constraints?.length
      ? ['', '### Restricciones', ...report.constraints.map((item) => `- ${item}`)]
      : []),
    ...(report.governance?.generalObjective
      ? ['', '### Objetivo general', report.governance.generalObjective]
      : []),
    ...(report.governance?.objectives?.length
      ? [
          '',
          '### Objetivos específicos',
          ...report.governance.objectives.map((o) => `- **${o.code}:** ${o.title}`),
        ]
      : []),
    ...(report.governance?.inScope?.length
      ? ['', '### Dentro de alcance (In-Scope)', ...report.governance.inScope.map((item) => `- ${item}`)]
      : []),
    ...(report.governance?.outOfScope?.length
      ? ['', '### Fuera de alcance (Out-of-Scope)', ...report.governance.outOfScope.map((item) => `- ${item}`)]
      : []),
    '',
    '## 2. Matriz de Trazabilidad (RTM)',
    '',
  ];

  if (report.requirements.length === 0) {
    lines.push('_Aún no hay requisitos guardados._', '');
  } else {
    lines.push(
      noPriority ? '| ID | Tipo | Requisito | Verificación | Fuente | Estado |' : '| ID | Tipo | Requisito | Prioridad | Verificación | Fuente | Estado |',
      noPriority ? '|---|---|---|---|---|---|' : '|---|---|---|---|---|---|---|',
      ...report.requirements.map((req) => {
        const kind = (req.kind || 'functional') as RequirementKind;
        const priority = req.priority
          ? { category: req.priority as RequirementPriorityCategory, rationale: req.priorityRationale ?? '' }
          : undefined;
        const flex = formatFlexiblePriority(
          (report.prioritizationMethod || 'moscow') as PrioritizationMethod,
          req.priorityData,
          req.priority,
          req.priorityRationale,
        );
        const isIncomplete = !req.sourceId || !req.acceptanceCriterion;
        return `| ${displayRequirementId(req.codeNumber ?? req.id)} | ${requirementKindShortLabel(kind)} | ${req.statement.replaceAll('|', '\\|').replaceAll('\n', ' ')} |${noPriority ? '' : ` ${flex ? flex.short : priorityLabel(priority)} |`} ${verificationMethodLabel(req.verificationMethod)} | ${req.sourceTitle ?? 'Falta fuente'} | ${isIncomplete ? 'Incompleto' : 'Completo'} |`;
      }),
      '',
    );
  }

  function pushRequirementBlock(req: ExportReportData['requirements'][number]) {
    const kind = (req.kind || 'functional') as RequirementKind;
    const priority = req.priority
      ? { category: req.priority as RequirementPriorityCategory, rationale: req.priorityRationale ?? '' }
      : undefined;
    const flex = formatFlexiblePriority(
      (report.prioritizationMethod || 'moscow') as PrioritizationMethod,
      req.priorityData,
      req.priority,
      req.priorityRationale,
    );
    const nfrLabel = nfrCategoryLabel(req.nfrCategory);
    const effectiveRationale = flex?.rationale || req.priorityRationale;
    const linkedObjective = req.objectiveId
      ? report.governance?.objectives?.find((o) => o.id === req.objectiveId)
      : undefined;
    lines.push(
      `### ${displayRequirementId(req.codeNumber ?? req.id)} · ${requirementKindShortLabel(kind)}${nfrLabel ? ` · ${nfrLabel}` : ''}`,
      '',
      req.statement,
      '',
      `- **Estado:** ${requirementCompletenessLabel({ hasSource: Boolean(req.sourceId), hasCriterion: Boolean(req.acceptanceCriterion) })}`,
      ...(req.lifecycleState ? [`- **Ciclo de vida:** ${lifecycleStateLabel(req.lifecycleState)}`] : []),
      ...(linkedObjective ? [`- **Objetivo vinculado:** ${linkedObjective.code} · ${linkedObjective.title}`] : []),
      `- **Tipo:** ${requirementKindLabel(kind)}${nfrLabel ? ` (${nfrLabel})` : ''}`,
      `- **Método de verificación:** ${verificationMethodLabel(req.verificationMethod)}`,
      ...(noPriority ? [] : [`- **Prioridad:** ${flex ? flex.label : priorityLabel(priority)}`]),
      ...(!noPriority && effectiveRationale ? [`- **Justificación:** ${effectiveRationale}`] : []),
      ...(req.dependencies?.length
        ? [
            `- **Dependencias / Conflictos:** ${req.dependencies
              .map((dep) => {
                const target = report.requirements.find((r) => r.id === dep.targetRequirementId);
                const code = displayRequirementId(target?.codeNumber ?? dep.targetRequirementId);
                return `${DEPENDENCY_RELATION_LABELS[dep.relation]} ${code}${dep.note ? ` (${dep.note})` : ''}`;
              })
              .join('; ')}`,
          ]
        : []),
      `- **Fuente:** ${req.sourceTitle && req.sourceUrl ? `[${req.sourceTitle}](${req.sourceUrl})` : 'Falta una fuente de este proyecto'}`,
      `- **${standard === 'agile' ? 'Fit Criterion (BDD)' : 'Criterio de aceptación'}:** ${req.acceptanceCriterion || 'Falta definir el criterio'}`,
      `- **Revisión del criterio:** ${reviewStateLabel(req.criterionReviewState as CriterionReviewState)}`,
      ...(req.questionLinks.length
        ? [`- **Preguntas vinculadas:** ${req.questionLinks.map((q) => `${q.prompt} (${q.status === 'open' ? 'abierta' : 'resuelta'})`).join('; ')}`]
        : []),
      '',
    );

    if (req.measurements?.length) {
      lines.push(
        '#### Medidas y parámetros',
        '',
        '| Parámetro | Valor | Unidad |',
        '|---|---|---|',
        ...req.measurements.map(
          (m) =>
            `| ${m.label.replaceAll('|', '\\|')} | ${m.value.replaceAll('|', '\\|')} | ${(m.unit || '—').replaceAll('|', '\\|')} |`,
        ),
        '',
      );
    }

    if (req.checklist?.length) {
      lines.push(
        '#### Checklist',
        '',
        ...req.checklist.map((item) => `- [${item.checked ? 'x' : ' '}] ${item.text}`),
        '',
      );
    }

    if (req.customTables?.length) {
      for (const table of req.customTables) {
        lines.push(
          `#### ${table.title}`,
          '',
          `| ${table.columns.map((c) => c.replaceAll('|', '\\|')).join(' | ')} |`,
          `|${table.columns.map(() => '---').join('|')}|`,
          ...table.rows.map(
            (row) => `| ${row.map((cell) => (cell || '—').replaceAll('|', '\\|').replaceAll('\n', ' ')).join(' | ')} |`,
          ),
          '',
        );
      }
    }

    const reqAttachments = (report.attachments ?? []).filter((att) => att.requirementId === req.id);
    if (reqAttachments.length > 0) {
      lines.push(
        '#### Planos y archivos adjuntos',
        '',
        ...reqAttachments.map((att) => `- **${att.title}** (\`${att.fileName}\`)`),
        '',
      );
    }
  }

  if (standard === 'agile') {
    lines.push(noPriority ? '## 3. Backlog' : '## 3. Backlog priorizado (MoSCoW)', '');
    for (const req of report.requirements) pushRequirementBlock(req);
  } else {
    lines.push('## 3. Requisitos funcionales (FR)', '');
    if (functionalReqs.length === 0) lines.push('_No hay requisitos funcionales registrados._', '');
    else for (const req of functionalReqs) pushRequirementBlock(req);

    lines.push('## 4. Requisitos no funcionales (NFR)', '');
    if (nonFunctionalReqs.length === 0) lines.push('_No hay requisitos no funcionales registrados._', '');
    else for (const req of nonFunctionalReqs) pushRequirementBlock(req);
  }

  if (outOfScope.length > 0) {
    lines.push("## Fuera de alcance en esta entrega (Won't)", '');
    for (const req of outOfScope) {
      lines.push(`- **${displayRequirementId(req.codeNumber ?? req.id)}:** ${req.statement}${req.priorityRationale ? ` — ${req.priorityRationale}` : ''}`);
    }
    lines.push('');
  }

  lines.push('## Fuentes registradas', '');
  if (report.sources.length === 0) {
    lines.push('_Aún no hay fuentes guardadas._', '');
  } else {
    for (const source of report.sources) {
      lines.push(`- [${source.title}](${source.url})`);
    }
    lines.push('');
  }

  lines.push('## Preguntas', '');
  const openQuestions = report.questions.filter((q) => q.status === 'open');
  const resolvedQuestions = report.questions.filter((q) => q.status === 'resolved');

  lines.push('### Preguntas abiertas', '');
  if (openQuestions.length === 0) {
    lines.push('_Aún no hay preguntas abiertas._', '');
  } else {
    for (const q of openQuestions) lines.push(`- [ ] ${q.prompt}`);
    lines.push('');
  }

  lines.push('### Preguntas resueltas', '');
  if (resolvedQuestions.length === 0) {
    lines.push('_Aún no hay preguntas resueltas._', '');
  } else {
    for (const q of resolvedQuestions) {
      lines.push(`- [x] **${q.prompt}** — ${q.answer ?? ''}`);
    }
    lines.push('');
  }

  if (report.governance?.stakeholders?.length) {
    lines.push('## Matriz de Stakeholders', '');
    lines.push('| Interesado | Rol | Nivel de decisión | Interés |', '|---|---|---|---|');
    for (const s of report.governance.stakeholders) {
      lines.push(
        `| **${s.name.replaceAll('|', '\\|')}** | ${s.role.replaceAll('|', '\\|')} | ${STAKEHOLDER_LEVEL_LABELS[s.decisionLevel]} | ${(s.interest || '—').replaceAll('|', '\\|')} |`,
      );
    }
    lines.push('');
  }

  if (report.governance?.risks?.length) {
    lines.push('## Matriz de Riesgos', '');
    lines.push('| Riesgo | Probabilidad | Impacto | Nivel | Mitigación | Responsable |', '|---|---|---|---|---|---|');
    for (const r of report.governance.risks) {
      const sev = computeRiskSeverity(r.probability, r.impact);
      lines.push(
        `| **${r.title.replaceAll('|', '\\|')}** | ${RISK_SCALE_LABELS[r.probability]} | ${RISK_SCALE_LABELS[r.impact]} | ${RISK_SEVERITY_LABELS[sev]} | ${r.mitigation.replaceAll('|', '\\|')} | ${(r.owner || '—').replaceAll('|', '\\|')} |`,
      );
    }
    lines.push('');
  }

  if (report.glossary?.length) {
    lines.push('## Glosario del proyecto (IREB)', '');
    lines.push('| Término | Definición |', '|---|---|');
    for (const entry of report.glossary) {
      lines.push(`| **${entry.term.replaceAll('|', '\\|')}** | ${entry.definition.replaceAll('|', '\\|').replaceAll('\n', ' ')} |`);
    }
    lines.push('');
  }

  if (report.governance?.versions?.length) {
    lines.push('## Control de Versiones', '');
    lines.push('| Versión | Fecha | Autor | Estado | Resumen de cambios |', '|---|---|---|---|---|');
    for (const v of report.governance.versions) {
      lines.push(`| ${v.version} | ${v.date} | ${v.author} | ${VERSION_STATUS_LABELS[v.status]} | ${v.summary.replaceAll('|', '\\|')} |`);
    }
    lines.push('');
  }

  if (report.governance?.signoffs?.length) {
    lines.push('## Aprobación y Firmas', '');
    lines.push('| Nombre | Rol | Estado | Fecha |', '|---|---|---|---|');
    for (const sig of report.governance.signoffs) {
      lines.push(`| ${sig.name} | ${sig.role} | ${APPROVAL_STATUS_LABELS[sig.status]} | ${sig.date || '—'} |`);
    }
    lines.push('');
  }

  const projectAttachments = (report.attachments ?? []).filter((att) => att.requirementId === null);
  if (projectAttachments.length > 0) {
    lines.push('## Anexo de planos y archivos adjuntos', '');
    for (const att of projectAttachments) {
      lines.push(`- **${att.title}** (\`${att.fileName}\`)`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
