/**
 * Formal Project Governance & Requirements Engineering models aligned with
 * ISO/IEC/IEEE 29148:2018, PMI/PMBOK, IIBA BABOK v3, and IREB CPRE:
 * - Objectives (General + Specific) & Explicit Scope (In/Out)
 * - Risk Matrix (Probability x Impact -> computed severity + mitigation)
 * - Stakeholder Matrix (Role & Decision Level)
 * - Document Version Control & Formal Approval Sign-off
 * - Requirement Lifecycle & Inter-Requirement Dependencies / Conflicts
 */

export type RiskScale = 'low' | 'medium' | 'high';
export type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface ProjectObjective {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly description?: string;
}

export interface ProjectRisk {
  readonly id: string;
  readonly title: string;
  readonly probability: RiskScale;
  readonly impact: RiskScale;
  readonly mitigation: string;
  readonly owner?: string;
}

export type StakeholderDecisionLevel = 'approver' | 'key_user' | 'technical' | 'consulted' | 'informed';

export interface ProjectStakeholder {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly decisionLevel: StakeholderDecisionLevel;
  readonly interest?: string;
}

export type DocumentVersionStatus = 'draft' | 'in_review' | 'approved';

export interface ProjectDocumentVersion {
  readonly id: string;
  readonly version: string;
  readonly date: string;
  readonly author: string;
  readonly summary: string;
  readonly status: DocumentVersionStatus;
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ProjectApprovalSignoff {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly status: ApprovalStatus;
  readonly date?: string;
}

export interface ProjectGovernanceData {
  readonly generalObjective?: string | null;
  readonly objectives?: readonly ProjectObjective[];
  readonly inScope?: readonly string[];
  readonly outOfScope?: readonly string[];
  readonly risks?: readonly ProjectRisk[];
  readonly stakeholders?: readonly ProjectStakeholder[];
  readonly versions?: readonly ProjectDocumentVersion[];
  readonly signoffs?: readonly ProjectApprovalSignoff[];
  /** Scrum / Kanban / Hybrid: conditions every finished item must meet. */
  readonly definitionOfDone?: readonly string[];
}

/**
 * Stakeholders are the single list of people involved. Projects created before the merge
 * kept a plain "affected people" list; those names are shown as stakeholders until the
 * stakeholder list is saved again (which clears the legacy list).
 */
export function mergeLegacyStakeholders(
  stakeholders: readonly ProjectStakeholder[] | undefined,
  affectedPeople: readonly string[] | null | undefined,
): ProjectStakeholder[] {
  const merged = [...(stakeholders ?? [])];
  const known = new Set(merged.map((s) => s.name.trim().toLocaleLowerCase('es')));
  (affectedPeople ?? []).forEach((name, index) => {
    const key = name.trim().toLocaleLowerCase('es');
    if (!key || known.has(key)) return;
    known.add(key);
    merged.push({ id: `stk-legacy-${index + 1}`, name: name.trim(), role: '', decisionLevel: 'key_user' });
  });
  return merged;
}

export type RequirementLifecycleState = 'draft' | 'in_review' | 'approved' | 'implemented' | 'verified';
export type DependencyRelation = 'depends_on' | 'conflicts_with' | 'relates_to';

export interface RequirementDependency {
  readonly targetRequirementId: number;
  readonly relation: DependencyRelation;
  readonly note?: string;
}

export const RISK_SCALE_LABELS: Record<RiskScale, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
};

export const RISK_SEVERITY_LABELS: Record<RiskSeverity, string> = {
  low: 'Bajo',
  medium: 'Medio',
  high: 'Alto',
  critical: 'Crítico',
};

export function computeRiskSeverity(probability: RiskScale, impact: RiskScale): RiskSeverity {
  const score = (probability === 'high' ? 3 : probability === 'medium' ? 2 : 1) *
    (impact === 'high' ? 3 : impact === 'medium' ? 2 : 1);
  if (score >= 9) return 'critical';
  if (score >= 6) return 'high';
  if (score >= 3) return 'medium';
  return 'low';
}

export const STAKEHOLDER_LEVEL_LABELS: Record<StakeholderDecisionLevel, string> = {
  approver: 'Aprobador / Decisor',
  key_user: 'Usuario clave',
  technical: 'Técnico / Ejecutor',
  consulted: 'Consultado',
  informed: 'Informado',
};

export const VERSION_STATUS_LABELS: Record<DocumentVersionStatus, string> = {
  draft: 'Borrador',
  in_review: 'En revisión',
  approved: 'Aprobada',
};

export const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
  pending: 'Pendiente',
  approved: 'Aprobado',
  rejected: 'Rechazado',
};

export const LIFECYCLE_STATE_OPTIONS: readonly {
  readonly id: RequirementLifecycleState;
  readonly label: string;
  readonly tone: 'neutral' | 'warning' | 'info' | 'accent' | 'success';
}[] = [
  { id: 'draft', label: 'Borrador', tone: 'neutral' },
  { id: 'in_review', label: 'En revisión', tone: 'warning' },
  { id: 'approved', label: 'Aprobado', tone: 'info' },
  { id: 'implemented', label: 'Implementado', tone: 'accent' },
  { id: 'verified', label: 'Verificado', tone: 'success' },
];

export function lifecycleStateLabel(state: string | null | undefined): string {
  return LIFECYCLE_STATE_OPTIONS.find((s) => s.id === state)?.label ?? 'Borrador';
}

export const DEPENDENCY_RELATION_LABELS: Record<DependencyRelation, string> = {
  depends_on: 'Depende de',
  conflicts_with: 'Conflicto con',
  relates_to: 'Complementa a',
};
