import { check, foreignKey, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import type {
  ProjectGovernanceData,
  RequirementDependency,
} from './governance.ts';
import type {
  FlexiblePriorityData,
  ProjectCustomPrioritization,
  ProjectEnabledTools,
  ProjectGlossaryTerm,
} from './templates.ts';

export interface RequirementMeasurement {
  readonly label: string;
  readonly value: string;
  readonly unit: string;
}

export interface RequirementChecklistItem {
  readonly id: string;
  readonly text: string;
  readonly checked: boolean;
}

export interface RequirementCustomTable {
  readonly id: string;
  readonly title: string;
  readonly columns: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull(),
  name: text('name').notNull(),
  passwordHash: text('password_hash'),
  googleId: text('google_id'),
  avatarUrl: text('avatar_url'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex('users_email_unique').on(table.email),
  uniqueIndex('users_google_id_unique').on(table.googleId),
]);

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('sessions_user_id_idx').on(table.userId),
  index('sessions_expires_at_idx').on(table.expiresAt),
]);

export const passwordResetTokens = pgTable('password_reset_tokens', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('password_reset_tokens_user_id_idx').on(table.userId),
  index('password_reset_tokens_expires_at_idx').on(table.expiresAt),
]);

export const authRateLimits = pgTable('auth_rate_limits', {
  key: text('key').primaryKey(),
  attempts: integer('attempts').notNull(),
  windowStartedAt: timestamp('window_started_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('auth_rate_limits_window_started_at_idx').on(table.windowStartedAt),
]);

export const projects = pgTable('projects', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  problem: text('problem'),
  affectedPeople: text('affected_people').array(),
  assumptions: text('assumptions').array(),
  constraints: text('constraints').array(),
  domain: text('domain').default('software').notNull(),
  methodology: text('methodology').default('hybrid').notNull(),
  exportStandard: text('export_standard').default('iso29148').notNull(),
  prioritizationMethod: text('prioritization_method').default('moscow').notNull(),
  customPrioritization: jsonb('custom_prioritization').$type<ProjectCustomPrioritization>(),
  writingSyntax: text('writing_syntax').default('free').notNull(),
  enabledTools: jsonb('enabled_tools').$type<ProjectEnabledTools>(),
  glossary: jsonb('glossary').$type<ProjectGlossaryTerm[]>(),
  governance: jsonb('governance').$type<ProjectGovernanceData>(),
  tags: text('tags').array(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
  nextRequirementNumber: integer('next_requirement_number').default(1).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('projects_created_at_id_idx').on(table.createdAt, table.id),
  index('projects_user_id_idx').on(table.userId),
  index('projects_user_created_id_idx').on(table.userId, table.createdAt, table.id),
  check('projects_next_requirement_number_positive', sql`${table.nextRequirementNumber} >= 1`),
  check('projects_domain_valid', sql`${table.domain} IN ('software', 'architecture', 'engineering', 'design_3d', 'games_media', 'marketing_content', 'events_production', 'education_course', 'health', 'business', 'academic', 'personal', 'custom')`),
  check('projects_methodology_valid', sql`${table.methodology} IN ('predictive', 'scrum', 'kanban', 'hybrid', 'volere', 'technical', 'none')`),
  check('projects_export_standard_valid', sql`${table.exportStandard} IN ('iso29148', 'ieee830', 'agile', 'volere', 'technical_sheet', 'none')`),
  check('projects_prioritization_method_valid', sql`${table.prioritizationMethod} IN ('moscow', 'rag', 'eisenhower', 'impact_effort', 'rice', 'wsjf', 'kano', 'expert_judgment', 'weighted_matrix', 'simple', 'custom', 'none')`),
  check('projects_writing_syntax_valid', sql`${table.writingSyntax} IN ('free', 'ears', 'user_story')`),
]);

export const projectQuestions = pgTable('project_questions', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  prompt: text('prompt').notNull(),
  status: text('status').default('open').notNull(),
  answer: text('answer'),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check('project_questions_resolution_state_valid', sql`(
    (${table.status} = 'open' AND ${table.answer} IS NULL AND ${table.resolvedAt} IS NULL)
    OR
    (${table.status} = 'resolved' AND ${table.answer} IS NOT NULL AND ${table.answer} ~ '[^[:space:]]' AND ${table.resolvedAt} IS NOT NULL)
  )`),
  uniqueIndex('project_questions_project_id_id_unique').on(table.projectId, table.id),
  index('project_questions_project_status_idx').on(table.projectId, table.status),
]);

export const projectSources = pgTable('project_sources', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  url: text('url').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex('project_sources_project_id_id_unique').on(table.projectId, table.id),
]);

export const projectNotes = pgTable('project_notes', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  sourceId: uuid('source_id'),
  questionId: uuid('question_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  foreignKey({ columns: [table.projectId, table.sourceId], foreignColumns: [projectSources.projectId, projectSources.id], name: 'project_notes_project_source_fk' }),
  foreignKey({ columns: [table.projectId, table.questionId], foreignColumns: [projectQuestions.projectId, projectQuestions.id], name: 'project_notes_project_question_fk' }),
  index('project_notes_project_created_idx').on(table.projectId, table.createdAt, table.id),
  index('project_notes_project_source_idx').on(table.projectId, table.sourceId),
  index('project_notes_project_question_idx').on(table.projectId, table.questionId),
]);

export const projectRequirements = pgTable('project_requirements', {
  id: integer('id').generatedAlwaysAsIdentity().primaryKey(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  codeNumber: integer('code_number').notNull(),
  statement: text('statement').notNull(),
  kind: text('kind').default('functional').notNull(),
  nfrCategory: text('nfr_category'),
  verificationMethod: text('verification_method'),
  sourceId: uuid('source_id'),
  acceptanceCriterion: text('acceptance_criterion'),
  criterionReviewState: text('criterion_review_state').default('not_requested').notNull(),
  criterionReviewRevision: integer('criterion_review_revision').default(0).notNull(),
  priority: text('priority'),
  priorityRationale: text('priority_rationale'),
  priorityData: jsonb('priority_data').$type<FlexiblePriorityData>(),
  lifecycleState: text('lifecycle_state').default('draft').notNull(),
  objectiveId: text('objective_id'),
  dependencies: jsonb('dependencies').$type<RequirementDependency[]>(),
  measurements: jsonb('measurements').$type<RequirementMeasurement[]>(),
  checklist: jsonb('checklist').$type<RequirementChecklistItem[]>(),
  customTables: jsonb('custom_tables').$type<RequirementCustomTable[]>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex('project_requirements_project_id_id_unique').on(table.projectId, table.id),
  uniqueIndex('project_requirements_project_code_unique').on(table.projectId, table.codeNumber),
  index('project_requirements_project_source_idx').on(table.projectId, table.sourceId),
  check('project_requirements_code_number_positive', sql`${table.codeNumber} >= 1`),
  foreignKey({ columns: [table.projectId, table.sourceId], foreignColumns: [projectSources.projectId, projectSources.id], name: 'project_requirements_project_source_fk' }),
  check('project_requirements_priority_pair_valid', sql`(
    (${table.priority} IS NULL AND ${table.priorityRationale} IS NULL)
    OR
    (${table.priority} IS NOT NULL AND ${table.priorityRationale} IS NOT NULL
      AND ${table.priority} IN ('must', 'should', 'could', 'wont')
      AND ${table.priorityRationale} ~ '[^[:space:]]')
  )`),
  check('project_requirements_kind_valid', sql`${table.kind} IN ('functional', 'non_functional')`),
  check('project_requirements_nfr_category_valid', sql`(
    ${table.nfrCategory} IS NULL OR (
      ${table.kind} = 'non_functional'
      AND ${table.nfrCategory} IN (
        'functional_suitability',
        'performance',
        'compatibility',
        'interaction',
        'usability',
        'reliability',
        'security',
        'maintainability',
        'flexibility',
        'safety'
      )
    )
  )`),
  check('project_requirements_verification_method_valid', sql`(
    ${table.verificationMethod} IS NULL OR ${table.verificationMethod} IN ('test', 'inspection', 'demonstration', 'analysis')
  )`),
  check('project_requirements_criterion_review_state_valid', sql`${table.criterionReviewState} IN ('not_requested', 'pending', 'reviewed')`),
  check('project_requirements_lifecycle_state_valid', sql`${table.lifecycleState} IN ('draft', 'in_review', 'approved', 'implemented', 'verified')`),
  check('project_requirements_criterion_review_revision_nonnegative', sql`${table.criterionReviewRevision} >= 0`),
  check('project_requirements_criterion_review_requires_criterion', sql`(
    ${table.criterionReviewState} = 'not_requested' OR (
      ${table.acceptanceCriterion} IS NOT NULL AND ${table.acceptanceCriterion} ~ '[^[:space:]]'
    )
  )`),
]);

export const projectRequirementQuestions = pgTable('project_requirement_questions', {
  projectId: uuid('project_id').notNull(),
  requirementId: integer('requirement_id').notNull(),
  questionId: uuid('question_id').notNull(),
}, (table) => [
  primaryKey({ columns: [table.projectId, table.requirementId, table.questionId], name: 'project_requirement_questions_pk' }),
  index('project_requirement_questions_project_question_idx').on(table.projectId, table.questionId),
  foreignKey({ columns: [table.projectId, table.requirementId], foreignColumns: [projectRequirements.projectId, projectRequirements.id], name: 'project_requirement_questions_requirement_fk' }).onDelete('cascade'),
  foreignKey({ columns: [table.projectId, table.questionId], foreignColumns: [projectQuestions.projectId, projectQuestions.id], name: 'project_requirement_questions_question_fk' }),
]);

export const projectAttachments = pgTable('project_attachments', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  requirementId: integer('requirement_id'),
  title: text('title').notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  dataBase64: text('data_base64').default('').notNull(),
  storageKey: text('storage_key'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('project_attachments_project_created_idx').on(table.projectId, table.createdAt, table.id),
  index('project_attachments_project_requirement_idx').on(table.projectId, table.requirementId),
  foreignKey({
    columns: [table.projectId, table.requirementId],
    foreignColumns: [projectRequirements.projectId, projectRequirements.id],
    name: 'project_attachments_project_requirement_fk',
  }).onDelete('cascade'),
  check('project_attachments_size_valid', sql`${table.sizeBytes} > 0 AND ${table.sizeBytes} <= 5242880`),
]);
