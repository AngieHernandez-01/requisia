/**
 * What each methodology changes in practice: which fields make a requirement "ready",
 * the visible process steps, backlog ordering, board view and Definition of Done.
 */
import {
  hasCurrentPriority,
  type PrioritizationMethod,
  type PrioritizedRequirementLike,
  type ProjectEnabledTools,
  type ProjectMethodology,
} from './templates.ts';

export interface ReadinessRule {
  readonly source: boolean;
  readonly criterion: boolean;
  readonly verification: boolean;
  readonly priority: boolean;
  /** At least one measurement, checklist item or custom table. */
  readonly technicalEvidence: boolean;
}

export interface ProcessSignals {
  readonly goal: boolean;
  readonly scope: boolean;
  readonly stakeholders: number;
  readonly constraints: number;
  readonly definitionOfDone: number;
  readonly sources: number;
  readonly resolvedQuestions: number;
  readonly attachments: number;
  readonly requirements: number;
  readonly ready: number;
  readonly withCriterion: number;
  readonly withVerification: number;
  readonly prioritized: number;
  readonly inFlow: number;
  readonly approvedOrLater: number;
  readonly delivered: number;
  readonly withSpecs: number;
  readonly checklistItems: number;
}

export interface MethodologyStep {
  readonly label: string;
  /** What to do next when this step is still pending. */
  readonly hint: string;
  readonly done: (s: ProcessSignals) => boolean;
  /** Set when the step is completed in the governance drawer; the UI opens that tab. */
  readonly governanceTab?: 'objectives' | 'stakeholders';
}

export interface MethodologyProfile {
  readonly id: ProjectMethodology;
  readonly name: string;
  readonly readiness: ReadinessRule;
  readonly steps: readonly MethodologyStep[];
  readonly goalLabel: string;
  readonly criterionLabel: string;
  readonly usesDefinitionOfDone: boolean;
  readonly boardView: boolean;
  readonly orderByPriority: boolean;
}

const all = (count: number, total: number) => total > 0 && count === total;

const PROFILES: readonly MethodologyProfile[] = [
  {
    id: 'predictive',
    name: 'Predictivo',
    readiness: { source: true, criterion: true, verification: true, priority: false, technicalEvidence: false },
    goalLabel: 'Objetivo general',
    criterionLabel: 'Criterio de aceptación',
    usesDefinitionOfDone: false,
    boardView: false,
    orderByPriority: false,
    steps: [
      { label: 'Levantamiento', hint: 'Registra fuentes o resuelve preguntas para tener evidencia base.', done: (s) => s.sources > 0 || s.resolvedQuestions > 0 },
      { label: 'Especificación', hint: 'Completa fuente y criterio de aceptación en cada requisito.', done: (s) => all(s.ready, s.requirements) },
      { label: 'Verificación', hint: 'Define el método de verificación (prueba, inspección…) de cada requisito.', done: (s) => all(s.withVerification, s.requirements) },
      { label: 'Aprobación', hint: 'Lleva los requisitos a «Aprobado» en su ciclo de vida.', done: (s) => all(s.approvedOrLater, s.requirements) },
    ],
  },
  {
    id: 'scrum',
    name: 'Scrum',
    readiness: { source: false, criterion: true, verification: false, priority: true, technicalEvidence: false },
    goalLabel: 'Product Goal',
    criterionLabel: 'Criterios de aceptación',
    usesDefinitionOfDone: true,
    boardView: false,
    orderByPriority: true,
    steps: [
      { label: 'Product Goal', hint: 'Define el Product Goal del proyecto.', governanceTab: 'objectives', done: (s) => s.goal },
      { label: 'Product Backlog', hint: 'Prioriza cada elemento del backlog para ordenarlo.', done: (s) => all(s.prioritized, s.requirements) },
      { label: 'Refinamiento', hint: 'Escribe criterios Dado / Cuando / Entonces en cada elemento.', done: (s) => all(s.withCriterion, s.requirements) },
      { label: 'Definition of Done', hint: 'Define la Definition of Done del equipo.', governanceTab: 'objectives', done: (s) => s.definitionOfDone > 0 },
    ],
  },
  {
    id: 'kanban',
    name: 'Kanban',
    readiness: { source: false, criterion: true, verification: false, priority: false, technicalEvidence: false },
    goalLabel: 'Objetivo general',
    criterionLabel: 'Criterio de aceptación',
    usesDefinitionOfDone: true,
    boardView: true,
    orderByPriority: true,
    steps: [
      { label: 'Entradas', hint: 'Añade los primeros requisitos al tablero.', done: (s) => s.requirements > 0 },
      { label: 'Criterios claros', hint: 'Cada tarjeta necesita un criterio de aceptación antes de avanzar.', done: (s) => all(s.withCriterion, s.requirements) },
      { label: 'Flujo', hint: 'Mueve tarjetas por el tablero (En revisión → Aprobado → …).', done: (s) => s.inFlow > 0 },
      { label: 'Terminado', hint: 'Define cuándo una tarjeta está terminada (Definición de terminado).', governanceTab: 'objectives', done: (s) => s.definitionOfDone > 0 },
    ],
  },
  {
    id: 'hybrid',
    name: 'Híbrido',
    readiness: { source: true, criterion: true, verification: false, priority: true, technicalEvidence: false },
    goalLabel: 'Objetivo general',
    criterionLabel: 'Criterio de aceptación',
    usesDefinitionOfDone: true,
    boardView: false,
    orderByPriority: false,
    steps: [
      { label: 'Alcance formal', hint: 'Define el objetivo general y qué queda dentro y fuera del alcance.', governanceTab: 'objectives', done: (s) => s.goal && s.scope },
      { label: 'Backlog priorizado', hint: 'Prioriza cada requisito.', done: (s) => all(s.prioritized, s.requirements) },
      { label: 'Entregas iterativas', hint: 'Marca como «Implementado» lo que ya se entregó.', done: (s) => s.delivered > 0 },
      { label: 'Cierre', hint: 'Completa fuente y criterio, y define la Definition of Done.', done: (s) => all(s.ready, s.requirements) && s.definitionOfDone > 0 },
    ],
  },
  {
    id: 'volere',
    name: 'Volere',
    readiness: { source: true, criterion: true, verification: false, priority: true, technicalEvidence: false },
    goalLabel: 'Propósito del proyecto',
    criterionLabel: 'Fit Criterion (criterio de ajuste)',
    usesDefinitionOfDone: false,
    boardView: false,
    orderByPriority: false,
    steps: [
      { label: 'Interesados', hint: 'Registra a los interesados y sus roles.', governanceTab: 'stakeholders', done: (s) => s.stakeholders > 0 },
      { label: 'Justificación', hint: 'Prioriza cada requisito explicando por qué importa.', done: (s) => all(s.prioritized, s.requirements) },
      { label: 'Fit Criterion', hint: 'Escribe un criterio medible para cada requisito.', done: (s) => all(s.withCriterion, s.requirements) },
      { label: 'Quality Gateway', hint: 'Revisa cada requisito y llévalo a «Aprobado».', done: (s) => all(s.approvedOrLater, s.requirements) },
    ],
  },
  {
    id: 'technical',
    name: 'Técnico',
    readiness: { source: false, criterion: true, verification: false, priority: false, technicalEvidence: true },
    goalLabel: 'Objetivo general',
    criterionLabel: 'Criterio de aceptación',
    usesDefinitionOfDone: false,
    boardView: false,
    orderByPriority: false,
    steps: [
      { label: 'Planos y archivos', hint: 'Sube planos, fotos o documentos base.', done: (s) => s.attachments > 0 },
      { label: 'Especificaciones', hint: 'Añade medidas o tablas a los requisitos (botón Personalizar).', done: (s) => s.withSpecs > 0 },
      { label: 'Checklist', hint: 'Crea la checklist de verificación de obra o protocolo.', done: (s) => s.checklistItems > 0 },
      { label: 'Ficha lista', hint: 'Cada requisito necesita criterio y evidencia técnica.', done: (s) => all(s.ready, s.requirements) },
    ],
  },
  {
    id: 'none',
    name: 'Trabajo libre',
    readiness: { source: false, criterion: false, verification: false, priority: false, technicalEvidence: false },
    goalLabel: 'Objetivo general',
    criterionLabel: 'Criterio de aceptación',
    usesDefinitionOfDone: false,
    boardView: false,
    orderByPriority: false,
    steps: [],
  },
];

export function getMethodologyProfile(methodology: string | null | undefined): MethodologyProfile {
  return PROFILES.find((profile) => profile.id === methodology) ?? PROFILES.find((profile) => profile.id === 'hybrid')!;
}

export interface ReadinessInput extends PrioritizedRequirementLike {
  readonly sourceId: string | null;
  readonly acceptanceCriterion: string | null;
  readonly verificationMethod?: string | null;
  readonly measurements?: readonly unknown[] | null;
  readonly checklist?: readonly unknown[] | null;
  readonly customTables?: readonly unknown[] | null;
}

export interface ReadinessContext {
  readonly methodology: ProjectMethodology;
  readonly prioritizationMethod: PrioritizationMethod;
  readonly enabledTools?: ProjectEnabledTools | null;
}

/** Fields the methodology still needs for this requirement to be ready (empty = ready). */
export function requirementMissing(requirement: ReadinessInput, context: ReadinessContext): string[] {
  const profile = getMethodologyProfile(context.methodology);
  const rule = profile.readiness;
  const tools = context.enabledTools;
  const technicalToolsOn = !tools || tools.measurements || tools.checklist || tools.customTables;
  const missing: string[] = [];
  if (rule.source && !requirement.sourceId) missing.push('fuente');
  if (rule.criterion && !requirement.acceptanceCriterion) missing.push(profile.id === 'volere' ? 'Fit Criterion' : 'criterio');
  if (rule.verification && !requirement.verificationMethod) missing.push('método de verificación');
  if (rule.priority && context.prioritizationMethod !== 'none' && !hasCurrentPriority(requirement, context.prioritizationMethod)) {
    missing.push('prioridad');
  }
  if (rule.technicalEvidence && technicalToolsOn
    && !requirement.measurements?.length && !requirement.checklist?.length && !requirement.customTables?.length) {
    missing.push('medida, checklist o tabla');
  }
  return missing;
}

/** Plain-language summary of what "ready" means for this methodology. */
export function readinessSummary(context: ReadinessContext): string {
  const rule = getMethodologyProfile(context.methodology).readiness;
  const parts = [
    rule.source && 'fuente',
    rule.criterion && 'criterio',
    rule.verification && 'método de verificación',
    rule.priority && context.prioritizationMethod !== 'none' && 'prioridad',
    rule.technicalEvidence && 'evidencia técnica',
  ].filter(Boolean) as string[];
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts.at(-1)}` : parts[0];
  return list ? `con ${list}` : 'con su enunciado';
}

export interface ProcessRequirementInput extends ReadinessInput {
  readonly lifecycleState?: string | null;
}

export function buildProcessSignals(input: {
  readonly context: ReadinessContext;
  readonly requirements: readonly ProcessRequirementInput[];
  readonly governance: {
    readonly generalObjective?: string | null;
    readonly inScope?: readonly string[];
    readonly stakeholders?: readonly unknown[];
    readonly definitionOfDone?: readonly string[];
  };
  readonly constraints: number;
  readonly sources: number;
  readonly resolvedQuestions: number;
  readonly attachments: number;
}): ProcessSignals {
  const { requirements, context } = input;
  const state = (r: ProcessRequirementInput) => r.lifecycleState || 'draft';
  return {
    goal: Boolean(input.governance.generalObjective?.trim()),
    scope: Boolean(input.governance.inScope?.length),
    stakeholders: input.governance.stakeholders?.length ?? 0,
    constraints: input.constraints,
    definitionOfDone: input.governance.definitionOfDone?.length ?? 0,
    sources: input.sources,
    resolvedQuestions: input.resolvedQuestions,
    attachments: input.attachments,
    requirements: requirements.length,
    ready: requirements.filter((r) => requirementMissing(r, context).length === 0).length,
    withCriterion: requirements.filter((r) => Boolean(r.acceptanceCriterion)).length,
    withVerification: requirements.filter((r) => Boolean(r.verificationMethod)).length,
    prioritized: context.prioritizationMethod === 'none'
      ? requirements.length
      : requirements.filter((r) => hasCurrentPriority(r, context.prioritizationMethod)).length,
    inFlow: requirements.filter((r) => state(r) !== 'draft').length,
    approvedOrLater: requirements.filter((r) => ['approved', 'implemented', 'verified'].includes(state(r))).length,
    delivered: requirements.filter((r) => ['implemented', 'verified'].includes(state(r))).length,
    withSpecs: requirements.filter((r) => Boolean(r.measurements?.length || r.customTables?.length)).length,
    checklistItems: requirements.reduce((sum, r) => sum + (r.checklist?.length ?? 0), 0),
  };
}

export interface ProcessStepStatus {
  readonly label: string;
  readonly hint: string;
  readonly done: boolean;
  readonly governanceTab?: 'objectives' | 'stakeholders';
}

export function methodologyProcess(methodology: ProjectMethodology, signals: ProcessSignals): {
  readonly steps: readonly ProcessStepStatus[];
  readonly next: ProcessStepStatus | null;
} {
  const steps = getMethodologyProfile(methodology).steps.map((step) => ({ ...step, done: step.done(signals) }));
  return { steps, next: steps.find((step) => !step.done) ?? null };
}
