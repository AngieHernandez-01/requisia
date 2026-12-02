import type { CriterionReviewState, RequirementKind, RequirementPriorityCategory } from './web.ts';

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
    sourceId: string | null;
    sourceTitle: string | null;
    sourceUrl: string | null;
    acceptanceCriterion: string | null;
    criterionReviewState: string;
    criterionReviewRevision: number;
    priority: string | null;
    priorityRationale: string | null;
    questionLinks: readonly { id: string; prompt: string; status: string }[];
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
  const safe = value.replaceAll('"', '""');
  return /[",\r\n]/.test(safe) ? `"${safe}"` : safe;
}

export function buildTraceabilityCsv(report: ExportReportData): string {
  const header = [
    'ID',
    'Tipo',
    'Enunciado',
    'Estado',
    'Prioridad MoSCoW',
    'Justificación',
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
    const questionsText = req.questionLinks
      .map((q) => `${q.prompt} (${q.status === 'open' ? 'abierta' : 'resuelta'})`)
      .join(' | ');
    return [
      displayRequirementId(req.codeNumber ?? req.id),
      requirementKindLabel(kind),
      req.statement,
      requirementCompletenessLabel({ hasSource: Boolean(req.sourceId), hasCriterion: Boolean(req.acceptanceCriterion) }),
      priorityLabel(priority),
      req.priorityRationale ?? '',
      req.sourceTitle ?? '',
      req.sourceUrl ?? '',
      req.acceptanceCriterion ?? '',
      reviewStateLabel(req.criterionReviewState as CriterionReviewState),
      questionsText,
    ].map(csvCell).join(',');
  });

  return `\uFEFF${[header.map(csvCell).join(','), ...rows].join('\r\n')}\r\n`;
}

export function buildMarkdownReport(report: ExportReportData): string {
  const lines: string[] = [
    `# ${report.name}`,
    '',
    '> Especificación generada desde Requisia a partir de los datos guardados del proyecto.',
    '',
    '## Contexto del proyecto',
    '',
    '### Problema',
    report.problem || '_Aún no definido._',
    '',
    '### Personas afectadas',
    ...(report.affectedPeople?.length
      ? report.affectedPeople.map((person) => `- ${person}`)
      : ['_Aún no definido._']),
    ...(report.assumptions?.length
      ? ['', '### Supuestos', ...report.assumptions.map((item) => `- ${item}`)]
      : []),
    ...(report.constraints?.length
      ? ['', '### Restricciones', ...report.constraints.map((item) => `- ${item}`)]
      : []),
    '',
    '## Requisitos',
    '',
  ];

  if (report.requirements.length === 0) {
    lines.push('_Aún no hay requisitos guardados._', '');
  } else {
    for (const req of report.requirements) {
      const kind = (req.kind || 'functional') as RequirementKind;
      const priority = req.priority
        ? { category: req.priority as RequirementPriorityCategory, rationale: req.priorityRationale ?? '' }
        : undefined;
      lines.push(
        `### ${displayRequirementId(req.codeNumber ?? req.id)} · ${requirementKindShortLabel(kind)}`,
        '',
        req.statement,
        '',
        `- **Estado:** ${requirementCompletenessLabel({ hasSource: Boolean(req.sourceId), hasCriterion: Boolean(req.acceptanceCriterion) })}`,
        `- **Tipo:** ${requirementKindLabel(kind)}`,
        `- **Prioridad MoSCoW:** ${priorityLabel(priority)}`,
        ...(req.priorityRationale ? [`- **Justificación:** ${req.priorityRationale}`] : []),
        `- **Fuente:** ${req.sourceTitle && req.sourceUrl ? `[${req.sourceTitle}](${req.sourceUrl})` : 'Falta una fuente de este proyecto'}`,
        `- **Criterio de aceptación:** ${req.acceptanceCriterion || 'Falta definir el criterio'}`,
        `- **Revisión del criterio:** ${reviewStateLabel(req.criterionReviewState as CriterionReviewState)}`,
        ...(req.questionLinks.length
          ? [`- **Preguntas vinculadas:** ${req.questionLinks.map((q) => `${q.prompt} (${q.status === 'open' ? 'abierta' : 'resuelta'})`).join('; ')}`]
          : []),
        '',
      );
    }
  }

  const outOfScope = report.requirements.filter((r) => r.priority === 'wont');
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

  return lines.join('\n');
}
