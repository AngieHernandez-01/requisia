import type {
  ProjectGovernanceData,
  RequirementLifecycleState,
} from './governance.ts';
import type {
  RequirementChecklistItem,
  RequirementCustomTable,
  RequirementMeasurement,
} from './schema.ts';
import {
  DEFAULT_ENABLED_TOOLS,
  DOMAIN_PRESETS,
  EXPORT_STANDARD_OPTIONS,
  METHODOLOGY_OPTIONS,
  PRIORITIZATION_METHODS,
  WRITING_SYNTAX_OPTIONS,
  type FlexiblePriorityData,
  type PrioritizationMethod,
  type ProjectCustomPrioritization,
  type ProjectDomain,
  type ProjectEnabledTools,
  type ProjectExportStandard,
  type ProjectGlossaryTerm,
  type ProjectMethodology,
  type WritingSyntax,
} from './templates.ts';
import {
  parseProjectGlossaryInput,
  parseProjectGovernanceInput,
  parseProjectInput,
  parseProjectSourceInput,
  parseProjectTemplateUpdateInput,
  parseQuestionInput,
  parseRequirementBlocksInput,
  parseRequirementInput,
  parseRequirementPriorityInput,
  type NfrCategory,
  type RequirementKind,
  type RequirementPriorityCategory,
  type VerificationMethod,
} from './web.ts';

export const MAX_IMPORT_JSON_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_IMPORT_SOURCES = 100;
const MAX_IMPORT_QUESTIONS = 100;
const MAX_IMPORT_NOTES = 100;
const MAX_IMPORT_REQUIREMENTS = 200;
const MAX_TAGS = 15;

export interface ParsedImportedSource {
  readonly title: string;
  readonly url: string;
}

export interface ParsedImportedQuestion {
  readonly prompt: string;
  readonly answer?: string;
}

export interface ParsedImportedNote {
  readonly body: string;
  readonly sourceIndex?: number;
  readonly questionIndex?: number;
}

export interface ParsedImportedRequirement {
  readonly statement: string;
  readonly kind: RequirementKind;
  readonly nfrCategory?: NfrCategory;
  readonly verificationMethod?: VerificationMethod;
  readonly lifecycleState: RequirementLifecycleState;
  readonly sourceIndex?: number;
  readonly acceptanceCriterion?: string;
  readonly priority?: RequirementPriorityCategory;
  readonly priorityRationale?: string;
  readonly priorityData?: FlexiblePriorityData;
  readonly measurements?: readonly RequirementMeasurement[];
  readonly checklist?: readonly RequirementChecklistItem[];
  readonly customTables?: readonly RequirementCustomTable[];
  readonly questionIndexes: readonly number[];
}

export interface ParsedProjectImport {
  readonly project: {
    readonly name: string;
    readonly problem?: string;
    readonly affectedPeople?: readonly string[];
    readonly assumptions?: readonly string[];
    readonly constraints?: readonly string[];
    readonly domain: ProjectDomain;
    readonly methodology: ProjectMethodology;
    readonly exportStandard: ProjectExportStandard;
    readonly prioritizationMethod: PrioritizationMethod;
    readonly customPrioritization?: ProjectCustomPrioritization | null;
    readonly writingSyntax: WritingSyntax;
    readonly enabledTools: ProjectEnabledTools;
    readonly tags?: readonly string[];
    readonly glossary?: readonly ProjectGlossaryTerm[];
    readonly governance?: ProjectGovernanceData;
  };
  readonly sources: readonly ParsedImportedSource[];
  readonly questions: readonly ParsedImportedQuestion[];
  readonly notes: readonly ParsedImportedNote[];
  readonly requirements: readonly ParsedImportedRequirement[];
}

const VALID_LIFECYCLE_STATES = new Set<RequirementLifecycleState>([
  'draft',
  'in_review',
  'approved',
  'implemented',
  'verified',
]);

function parseOptionalStringList(
  value: unknown,
  fieldLabel: string,
  maxItems: number,
  maxLength: number,
): string[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) {
    throw new Error(`${fieldLabel} debe ser una lista de textos`);
  }
  const cleaned = value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0);
  if (cleaned.length > maxItems) {
    throw new Error(`${fieldLabel} admite como máximo ${maxItems} elementos`);
  }
  for (const item of cleaned) {
    if (item.length > maxLength) {
      throw new Error(`Cada elemento de ${fieldLabel} debe tener como máximo ${maxLength} caracteres`);
    }
  }
  return cleaned.length > 0 ? [...new Set(cleaned)] : undefined;
}

function parseOptionalIndex(value: unknown, maxExclusive: number): number | undefined {
  if (typeof value !== 'number' || !Number.isInteger(value)) return undefined;
  if (value < 0 || value >= maxExclusive) return undefined;
  return value;
}

export function buildAiProjectTemplate(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    _instrucciones_ia: {
      objetivo:
        'Completa este archivo JSON con los datos del proyecto que te describa el usuario y devuélvelo únicamente como JSON válido (sin comentarios) para importarlo directamente en Requisia.',
      reglas: [
        'Conserva exactamente los nombres de las claves y devuelve JSON válido.',
        'Para campos tipo select (domain, methodology, exportStandard, prioritizationMethod, writingSyntax, kind, nfrCategory, verificationMethod, lifecycleState, priority), usa EXCLUSIVAMENTE uno de los identificadores exactos de valores_permitidos (solo el código, sin paréntesis ni traducciones).',
        'Puedes eliminar los elementos de ejemplo y agregar los reales del proyecto.',
        'Las URLs en sources deben empezar por https:// o http://.',
        'sourceIndex y questionIndexes usan índices empezando en 0 según el orden en los arreglos sources y questions.',
        'Si un campo opcional no aplica, déjalo vacío o elimínalo.',
      ],
      valores_permitidos: {
        domain: DOMAIN_PRESETS.map((d) => d.id),
        domain_descripcion: Object.fromEntries(DOMAIN_PRESETS.map((d) => [d.id, d.label])),
        methodology: METHODOLOGY_OPTIONS.map((m) => m.id),
        exportStandard: EXPORT_STANDARD_OPTIONS.map((e) => e.id),
        prioritizationMethod: PRIORITIZATION_METHODS.map((p) => p.id),
        writingSyntax: WRITING_SYNTAX_OPTIONS.map((w) => w.id),
        requirementKind: ['functional', 'non_functional'],
        nfrCategory: [
          'functional_suitability',
          'performance',
          'compatibility',
          'interaction',
          'usability',
          'reliability',
          'security',
          'maintainability',
          'flexibility',
          'safety',
        ],
        verificationMethod: ['test', 'inspection', 'demonstration', 'analysis'],
        lifecycleState: ['draft', 'in_review', 'approved', 'implemented', 'verified'],
        moscowPriority: ['must', 'should', 'could', 'wont'],
      },
    },
    project: {
      name: 'Nombre de tu proyecto',
      domain: 'design_3d',
      methodology: 'kanban',
      exportStandard: 'none',
      prioritizationMethod: 'moscow',
      writingSyntax: 'free',
      enabledTools: {
        attachments: true,
        measurements: true,
        checklist: true,
        customTables: false,
        nfrIso25010: false,
        glossary: false,
        assumptionsConstraints: false,
      },
      tags: ['Ejemplo', '2026'],
      problem: 'Describe aquí en 2 o 3 frases qué quieres construir o resolver.',
      affectedPeople: ['Persona o rol principal', 'Público o cliente'],
      assumptions: [],
      constraints: [],
      glossary: [],
    },
    sources: [
      {
        title: 'Referencia principal del proyecto',
        url: 'https://ejemplo.com/referencia',
      },
    ],
    questions: [
      {
        prompt: '¿Qué estilo visual o formato final se espera?',
        answer: '',
      },
    ],
    notes: [
      {
        body: 'Nota inicial de contexto o decisión tomada.',
        sourceIndex: 0,
      },
    ],
    requirements: [
      {
        statement: 'Primer entregable o requisito concreto y verificable.',
        kind: 'functional',
        lifecycleState: 'draft',
        sourceIndex: 0,
        acceptanceCriterion: 'Cómo sabrás que este punto quedó terminado y bien hecho.',
        priority: 'must',
        priorityRationale: 'Es indispensable para la primera versión.',
        measurements: [
          { label: 'Resolución', value: '1920x1080', unit: 'px' },
        ],
        checklist: [
          { text: 'Primer paso técnico', checked: false },
          { text: 'Revisión final', checked: false },
        ],
        questionIndexes: [0],
      },
    ],
  };
}

export function parseProjectImportPayload(value: unknown): ParsedProjectImport {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('El archivo debe contener un objeto JSON válido de Requisia');
  }
  const root = value as Record<string, unknown>;
  const rawProject = root.project;
  if (!rawProject || typeof rawProject !== 'object' || Array.isArray(rawProject)) {
    throw new Error('Falta la sección "project" en el archivo JSON');
  }
  const p = rawProject as Record<string, unknown>;

  const baseProject = parseProjectInput({
    name: p.name,
    problem: typeof p.problem === 'string' ? p.problem : undefined,
    affectedPeople: Array.isArray(p.affectedPeople) ? p.affectedPeople : undefined,
  });

  const parsedTemplate = parseProjectTemplateUpdateInput({
    domain: p.domain ?? 'custom',
    methodology: p.methodology ?? 'none',
    exportStandard: p.exportStandard ?? 'none',
    prioritizationMethod: p.prioritizationMethod ?? 'none',
    customPrioritization: p.customPrioritization ?? null,
    writingSyntax: p.writingSyntax ?? 'free',
    enabledTools: p.enabledTools ?? DEFAULT_ENABLED_TOOLS,
  });
  const template = {
    domain: parsedTemplate.domain ?? 'custom',
    methodology: parsedTemplate.methodology ?? 'none',
    exportStandard: parsedTemplate.exportStandard ?? 'none',
    prioritizationMethod: parsedTemplate.prioritizationMethod ?? 'none',
    customPrioritization: parsedTemplate.customPrioritization ?? undefined,
    writingSyntax: parsedTemplate.writingSyntax ?? 'free',
    enabledTools: parsedTemplate.enabledTools ?? DEFAULT_ENABLED_TOOLS,
  };

  const assumptions = parseOptionalStringList(p.assumptions, 'Supuestos', 20, 240);
  const constraints = parseOptionalStringList(p.constraints, 'Restricciones', 20, 240);
  const tags = parseOptionalStringList(p.tags, 'Etiquetas', MAX_TAGS, 40);

  const glossary = Array.isArray(p.glossary) && p.glossary.length > 0
    ? (parseProjectGlossaryInput({ terms: p.glossary }) ?? undefined)
    : undefined;

  const governance =
    p.governance && typeof p.governance === 'object' && !Array.isArray(p.governance)
      ? parseProjectGovernanceInput(p.governance)
      : undefined;

  // Sources
  const rawSources = root.sources === undefined ? [] : root.sources;
  if (!Array.isArray(rawSources)) throw new Error('La sección "sources" debe ser una lista');
  if (rawSources.length > MAX_IMPORT_SOURCES) {
    throw new Error(`El archivo admite como máximo ${MAX_IMPORT_SOURCES} fuentes`);
  }
  const sources: ParsedImportedSource[] = rawSources.map((item, idx) => {
    try {
      return parseProjectSourceInput(item);
    } catch (error) {
      throw new Error(`Fuente #${idx + 1}: ${error instanceof Error ? error.message : 'no válida'}`);
    }
  });

  // Questions
  const rawQuestions = root.questions === undefined ? [] : root.questions;
  if (!Array.isArray(rawQuestions)) throw new Error('La sección "questions" debe ser una lista');
  if (rawQuestions.length > MAX_IMPORT_QUESTIONS) {
    throw new Error(`El archivo admite como máximo ${MAX_IMPORT_QUESTIONS} preguntas`);
  }
  const questions: ParsedImportedQuestion[] = rawQuestions.map((item, idx) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`Pregunta #${idx + 1}: formato no válido`);
    }
    const q = item as Record<string, unknown>;
    try {
      const { prompt } = parseQuestionInput({ prompt: q.prompt });
      const answer = typeof q.answer === 'string' && q.answer.trim().length > 0
        ? q.answer.trim().slice(0, 2000)
        : undefined;
      return { prompt, ...(answer ? { answer } : {}) };
    } catch (error) {
      throw new Error(`Pregunta #${idx + 1}: ${error instanceof Error ? error.message : 'no válida'}`);
    }
  });

  // Notes
  const rawNotes = root.notes === undefined ? [] : root.notes;
  if (!Array.isArray(rawNotes)) throw new Error('La sección "notes" debe ser una lista');
  if (rawNotes.length > MAX_IMPORT_NOTES) {
    throw new Error(`El archivo admite como máximo ${MAX_IMPORT_NOTES} notas`);
  }
  const notes: ParsedImportedNote[] = [];
  for (let idx = 0; idx < rawNotes.length; idx++) {
    const item = rawNotes[idx];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`Nota #${idx + 1}: formato no válido`);
    }
    const n = item as Record<string, unknown>;
    const body = typeof n.body === 'string' ? n.body.trim() : '';
    if (!body) continue;
    if (body.length > 4000) {
      throw new Error(`Nota #${idx + 1}: supera los 4000 caracteres`);
    }
    notes.push({
      body,
      sourceIndex: parseOptionalIndex(n.sourceIndex, sources.length),
      questionIndex: parseOptionalIndex(n.questionIndex, questions.length),
    });
  }

  // Requirements
  const rawReqs = root.requirements === undefined ? [] : root.requirements;
  if (!Array.isArray(rawReqs)) throw new Error('La sección "requirements" debe ser una lista');
  if (rawReqs.length > MAX_IMPORT_REQUIREMENTS) {
    throw new Error(`El archivo admite como máximo ${MAX_IMPORT_REQUIREMENTS} requisitos`);
  }
  const requirements: ParsedImportedRequirement[] = rawReqs.map((item, idx) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`Requisito #${idx + 1}: formato no válido`);
    }
    const r = item as Record<string, unknown>;
    try {
      const draft = parseRequirementInput({
        statement: r.statement,
        kind: r.kind,
        nfrCategory: r.nfrCategory,
        verificationMethod: r.verificationMethod,
        acceptanceCriterion: typeof r.acceptanceCriterion === 'string' ? r.acceptanceCriterion : undefined,
      });

      const lifecycleState: RequirementLifecycleState =
        typeof r.lifecycleState === 'string' && VALID_LIFECYCLE_STATES.has(r.lifecycleState as RequirementLifecycleState)
          ? (r.lifecycleState as RequirementLifecycleState)
          : 'draft';

      let priority: RequirementPriorityCategory | undefined;
      let priorityRationale: string | undefined;
      let priorityData: FlexiblePriorityData | undefined;

      if (template.prioritizationMethod !== 'none') {
        const fallbackRationale =
          typeof r.priorityRationale === 'string' && r.priorityRationale.trim().length > 0
            ? r.priorityRationale.trim()
            : 'Prioridad definida en plantilla importada.';

        if (r.priorityData && typeof r.priorityData === 'object' && !Array.isArray(r.priorityData)) {
          const pd = r.priorityData as Record<string, unknown>;
          const parsedPrio = parseRequirementPriorityInput({
            method: pd.method ?? template.prioritizationMethod,
            category: pd.value ?? r.priority,
            value: pd.value,
            label: pd.label,
            score: pd.score,
            factors: pd.factors,
            rationale: typeof pd.rationale === 'string' && pd.rationale.trim() ? pd.rationale : fallbackRationale,
          });
          priority = parsedPrio.category ?? undefined;
          priorityRationale = parsedPrio.rationale;
          priorityData = parsedPrio.priorityData;
        } else if (typeof r.priority === 'string' && r.priority.trim().length > 0) {
          const parsedPrio = parseRequirementPriorityInput({
            method: 'moscow',
            category: r.priority.trim(),
            rationale: fallbackRationale,
          });
          priority = parsedPrio.category ?? undefined;
          priorityRationale = parsedPrio.rationale;
          priorityData = parsedPrio.priorityData;
        }
      }

      const hasBlocks =
        Array.isArray(r.measurements) ||
        Array.isArray(r.checklist) ||
        Array.isArray(r.customTables);
      const blocks = hasBlocks
        ? parseRequirementBlocksInput({
            ...(Array.isArray(r.measurements) ? { measurements: r.measurements } : {}),
            ...(Array.isArray(r.checklist)
              ? {
                  checklist: r.checklist.map((c, cIdx) => {
                    const obj = c && typeof c === 'object' ? (c as Record<string, unknown>) : {};
                    return {
                      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : `chk-${idx}-${cIdx}`,
                      text: obj.text,
                      checked: Boolean(obj.checked),
                    };
                  }),
                }
              : {}),
            ...(Array.isArray(r.customTables)
              ? {
                  customTables: r.customTables.map((t, tIdx) => {
                    const obj = t && typeof t === 'object' ? (t as Record<string, unknown>) : {};
                    return {
                      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : `tbl-${idx}-${tIdx}`,
                      title: obj.title,
                      columns: obj.columns,
                      rows: obj.rows,
                    };
                  }),
                }
              : {}),
          })
        : undefined;

      const questionIndexes = Array.isArray(r.questionIndexes)
        ? [
            ...new Set(
              r.questionIndexes
                .map((qIdx) => parseOptionalIndex(qIdx, questions.length))
                .filter((qIdx): qIdx is number => qIdx !== undefined),
            ),
          ]
        : [];

      return {
        statement: draft.statement,
        kind: draft.kind,
        ...(draft.nfrCategory ? { nfrCategory: draft.nfrCategory } : {}),
        ...(draft.verificationMethod ? { verificationMethod: draft.verificationMethod } : {}),
        lifecycleState,
        sourceIndex: parseOptionalIndex(r.sourceIndex, sources.length),
        ...(draft.acceptanceCriterion ? { acceptanceCriterion: draft.acceptanceCriterion } : {}),
        ...(priority ? { priority } : {}),
        ...(priorityRationale ? { priorityRationale } : {}),
        ...(priorityData ? { priorityData } : {}),
        ...(blocks?.measurements?.length ? { measurements: blocks.measurements } : {}),
        ...(blocks?.checklist?.length ? { checklist: blocks.checklist } : {}),
        ...(blocks?.customTables?.length ? { customTables: blocks.customTables } : {}),
        questionIndexes,
      };
    } catch (error) {
      throw new Error(`Requisito #${idx + 1}: ${error instanceof Error ? error.message : 'no válido'}`);
    }
  });

  return {
    project: {
      name: baseProject.name,
      ...(baseProject.problem ? { problem: baseProject.problem } : {}),
      ...(baseProject.affectedPeople ? { affectedPeople: baseProject.affectedPeople } : {}),
      ...(assumptions ? { assumptions } : {}),
      ...(constraints ? { constraints } : {}),
      domain: template.domain,
      methodology: template.methodology,
      exportStandard: template.exportStandard,
      prioritizationMethod: template.prioritizationMethod,
      ...(template.customPrioritization ? { customPrioritization: template.customPrioritization } : {}),
      writingSyntax: template.writingSyntax,
      enabledTools: template.enabledTools,
      ...(tags ? { tags } : {}),
      ...(glossary ? { glossary } : {}),
      ...(governance ? { governance } : {}),
    },
    sources,
    questions,
    notes,
    requirements,
  };
}
