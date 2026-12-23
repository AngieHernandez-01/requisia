import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { addQuestion, createProject, type DiscoveryProject } from './domain.ts';
import { getDatabase } from './database.ts';
import type { ParsedProjectImport } from './project-transfer.ts';
import { deleteObjectFromR2 } from './r2-storage.ts';
import { projectAttachments, projectNotes, projectQuestions, projectRequirementQuestions, projectRequirements, projectSources, projects } from './schema.ts';
import { mergeLegacyStakeholders, type ProjectGovernanceData } from './governance.ts';
import { requirementMissing } from './methodology.ts';
import {
  getDomainPreset,
  normalizeEnabledTools,
  type PrioritizationMethod,
  type ProjectCustomPrioritization,
  type ProjectDomain,
  type ProjectEnabledTools,
  type ProjectExportStandard,
  type ProjectGlossaryTerm,
  type ProjectMethodology,
  type WritingSyntax,
} from './templates.ts';
import { transitionCriterionReview, type CriterionReviewState, type ProjectContextUpdateInput, type ProjectFormInput, type ProjectNoteInput, type ProjectSourceInput, type ProjectTemplateUpdateInput, type QuestionResolutionInput, type RequirementBlocksInput, type RequirementGovernanceInput, type RequirementInput, type RequirementPriorityInput, type RequirementQuestionLinksInput } from './web.ts';

function projectOwnerCondition(userId?: string | null) {
  if (userId === undefined) return undefined;
  return userId === null ? isNull(projects.userId) : eq(projects.userId, userId);
}

export async function isProjectAccessible(id: string, userId: string | null): Promise<boolean> {
  const [row] = await getDatabase().select({ id: projects.id }).from(projects)
    .where(and(eq(projects.id, id), projectOwnerCondition(userId))).limit(1);
  return row !== undefined;
}

export async function listProjects(userId?: string | null) {
  const ownerWhere = projectOwnerCondition(userId);
  const query = getDatabase().select({ id: projects.id, name: projects.name, createdAt: projects.createdAt })
    .from(projects);
  return (ownerWhere ? query.where(ownerWhere) : query).orderBy(asc(projects.createdAt), asc(projects.id));
}

export async function listProjectSummaries(userId?: string | null) {
  const db = getDatabase();
  const ownerWhere = projectOwnerCondition(userId);
  const base = db.select({
    id: projects.id,
    name: projects.name,
    domain: projects.domain,
    methodology: projects.methodology,
    exportStandard: projects.exportStandard,
    prioritizationMethod: projects.prioritizationMethod,
    enabledTools: projects.enabledTools,
    tags: projects.tags,
    archivedAt: projects.archivedAt,
    createdAt: projects.createdAt,
    openQuestionCount: sql<number>`count(DISTINCT ${projectQuestions.id}) FILTER (WHERE ${projectQuestions.status} = 'open')`.mapWith(Number),
  })
    .from(projects)
    .leftJoin(projectQuestions, eq(projects.id, projectQuestions.projectId));

  const rows = await (ownerWhere ? base.where(ownerWhere) : base)
    .groupBy(projects.id)
    .orderBy(desc(projects.createdAt), desc(projects.id));
  if (rows.length === 0) return [];

  // Readiness depends on each project's methodology, so it is computed with the same rule the UI uses.
  const requirementRows = await db.select({
    projectId: projectRequirements.projectId,
    sourceId: projectRequirements.sourceId,
    acceptanceCriterion: projectRequirements.acceptanceCriterion,
    verificationMethod: projectRequirements.verificationMethod,
    priority: projectRequirements.priority,
    priorityRationale: projectRequirements.priorityRationale,
    priorityData: projectRequirements.priorityData,
    measurements: projectRequirements.measurements,
    checklist: projectRequirements.checklist,
    customTables: projectRequirements.customTables,
  }).from(projectRequirements)
    .where(inArray(projectRequirements.projectId, rows.map((row) => row.id)));

  return rows.map(({ enabledTools, ...row }) => {
    const context = {
      methodology: (row.methodology || 'hybrid') as ProjectMethodology,
      prioritizationMethod: (row.prioritizationMethod || 'moscow') as PrioritizationMethod,
      enabledTools: normalizeEnabledTools(enabledTools),
    };
    const own = requirementRows.filter((req) => req.projectId === row.id);
    return {
      ...row,
      tags: row.tags ?? [],
      archivedAt: row.archivedAt ?? null,
      requirementCount: own.length,
      readyRequirementCount: own.filter((req) => requirementMissing(req, context).length === 0).length,
    };
  });
}

export async function saveProject(input: ProjectFormInput, userId: string | null = null) {
  const id = randomUUID();
  const project = createProject({ id, ...(input.problem ? { problem: input.problem } : {}) });
  // "Who is affected" from the wizard becomes the project's stakeholder list (one list of people).
  const stakeholders = mergeLegacyStakeholders([], input.affectedPeople);
  const preset = getDomainPreset(input.domain);
  const domain = input.domain ?? 'software';
  const methodology = input.methodology ?? (input.domain ? preset.defaultMethodology : 'hybrid');
  const exportStandard = input.exportStandard ?? (input.domain ? preset.defaultExportStandard : 'iso29148');
  const prioritizationMethod = input.prioritizationMethod ?? (input.domain ? preset.defaultPrioritization : 'moscow');
  const writingSyntax = input.writingSyntax ?? (input.domain ? preset.defaultSyntax : 'free');
  const enabledTools = input.enabledTools ?? (input.domain ? preset.defaultTools : null);

  return getDatabase().transaction(async (tx) => {
    const [saved] = await tx.insert(projects).values({
      id: project.id,
      userId,
      name: input.name,
      problem: project.problem ?? null,
      affectedPeople: null,
      ...(stakeholders.length ? { governance: { stakeholders } } : {}),
      domain,
      methodology,
      exportStandard,
      prioritizationMethod,
      customPrioritization: input.customPrioritization ?? null,
      writingSyntax,
      enabledTools,
    }).returning({ id: projects.id, name: projects.name });

    if (input.includeStarterQuestions && preset.starterQuestions.length > 0) {
      await tx.insert(projectQuestions).values(
        preset.starterQuestions.map((prompt) => ({
          id: randomUUID(),
          projectId: project.id,
          prompt,
          status: 'open',
        })),
      );
    }

    return saved!;
  });
}

export async function readProject(id: string, userId?: string | null): Promise<(DiscoveryProject & {
  name: string;
  createdAt: Date;
  assumptions?: readonly string[];
  constraints?: readonly string[];
  domain: ProjectDomain;
  methodology: ProjectMethodology;
  exportStandard: ProjectExportStandard;
  prioritizationMethod: PrioritizationMethod;
  customPrioritization: ProjectCustomPrioritization | null;
  writingSyntax: WritingSyntax;
  enabledTools: ProjectEnabledTools;
  glossary: readonly ProjectGlossaryTerm[];
  governance: ProjectGovernanceData;
  tags: readonly string[];
  archivedAt: Date | null;
}) | undefined> {
  const db = getDatabase();
  const ownerWhere = projectOwnerCondition(userId);
  const [row] = await db.select().from(projects)
    .where(ownerWhere ? and(eq(projects.id, id), ownerWhere) : eq(projects.id, id))
    .limit(1);
  if (!row) return undefined;
  const rows = await db.select().from(projectQuestions).where(eq(projectQuestions.projectId, id))
    .orderBy(asc(projectQuestions.createdAt), asc(projectQuestions.id));
  return {
    ...createProject({ id: row.id, ...(row.problem === null ? {} : { problem: row.problem }) }),
    name: row.name,
    createdAt: row.createdAt,
    ...(row.assumptions === null ? {} : { assumptions: [...row.assumptions] }),
    ...(row.constraints === null ? {} : { constraints: [...row.constraints] }),
    domain: (row.domain || 'software') as ProjectDomain,
    methodology: (row.methodology || 'hybrid') as ProjectMethodology,
    exportStandard: (row.exportStandard || 'iso29148') as ProjectExportStandard,
    prioritizationMethod: (row.prioritizationMethod || 'moscow') as PrioritizationMethod,
    customPrioritization: row.customPrioritization ?? null,
    writingSyntax: (row.writingSyntax || 'free') as WritingSyntax,
    enabledTools: normalizeEnabledTools(row.enabledTools),
    glossary: row.glossary ?? [],
    governance: { ...(row.governance ?? {}), stakeholders: mergeLegacyStakeholders(row.governance?.stakeholders, row.affectedPeople) },
    tags: row.tags ?? [],
    archivedAt: row.archivedAt ?? null,
    questions: rows.map((question) => question.status === 'resolved' && question.answer && question.resolvedAt
      ? { id: question.id, prompt: question.prompt, status: 'resolved' as const, answer: question.answer, resolvedAt: question.resolvedAt.toISOString() }
      : { id: question.id, prompt: question.prompt, status: 'open' as const }),
  };
}

export async function updateProjectTemplate(id: string, input: ProjectTemplateUpdateInput) {
  const values = {
    updatedAt: new Date(),
    ...(input.domain ? { domain: input.domain } : {}),
    ...(input.methodology ? { methodology: input.methodology } : {}),
    ...(input.exportStandard ? { exportStandard: input.exportStandard } : {}),
    ...(input.prioritizationMethod ? { prioritizationMethod: input.prioritizationMethod } : {}),
    ...(Object.hasOwn(input, 'customPrioritization') ? { customPrioritization: input.customPrioritization ?? null } : {}),
    ...(input.writingSyntax ? { writingSyntax: input.writingSyntax } : {}),
    ...(input.enabledTools ? { enabledTools: input.enabledTools } : {}),
  };
  const [updated] = await getDatabase().update(projects).set(values).where(eq(projects.id, id))
    .returning({
      id: projects.id,
      domain: projects.domain,
      methodology: projects.methodology,
      exportStandard: projects.exportStandard,
      prioritizationMethod: projects.prioritizationMethod,
      customPrioritization: projects.customPrioritization,
      writingSyntax: projects.writingSyntax,
      enabledTools: projects.enabledTools,
    });
  return updated;
}

export async function saveProjectGlossary(id: string, terms: ProjectGlossaryTerm[] | null) {
  const [updated] = await getDatabase().update(projects)
    .set({ glossary: terms, updatedAt: new Date() })
    .where(eq(projects.id, id))
    .returning({ id: projects.id, glossary: projects.glossary });
  return updated;
}

export async function saveProjectGovernance(id: string, patch: ProjectGovernanceData) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const [existing] = await tx.select({ governance: projects.governance })
      .from(projects).where(eq(projects.id, id)).for('update').limit(1);
    if (!existing) return undefined;
    const merged: ProjectGovernanceData = {
      ...(existing.governance ?? {}),
      ...patch,
    };
    const [updated] = await tx.update(projects)
      // Saving stakeholders absorbs the legacy affected-people list, so it is cleared.
      .set({ governance: merged, ...(patch.stakeholders ? { affectedPeople: null } : {}), updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning({ id: projects.id, governance: projects.governance });
    return updated;
  });
}

export async function saveRequirementGovernance(
  projectId: string,
  requirementId: number,
  input: RequirementGovernanceInput,
) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const [current] = await tx.select({ id: projectRequirements.id })
      .from(projectRequirements)
      .where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.id, requirementId)))
      .for('update').limit(1);
    if (!current) return undefined;

    if (input.dependencies?.length) {
      if (input.dependencies.some((dep) => dep.targetRequirementId === requirementId)) {
        throw new Error('Un requisito no puede depender de sí mismo');
      }
      const targetIds = [...new Set(input.dependencies.map((d) => d.targetRequirementId))];
      const validTargets = await tx.select({ id: projectRequirements.id })
        .from(projectRequirements)
        .where(and(
          eq(projectRequirements.projectId, projectId),
          inArray(projectRequirements.id, targetIds),
        ));
      if (validTargets.length !== targetIds.length) {
        throw new Error('Todos los requisitos vinculados deben pertenecer a este proyecto');
      }
    }

    const values = {
      updatedAt: new Date(),
      ...(input.lifecycleState ? { lifecycleState: input.lifecycleState } : {}),
      ...(Object.hasOwn(input, 'objectiveId') ? { objectiveId: input.objectiveId ?? null } : {}),
      ...(Object.hasOwn(input, 'dependencies')
        ? { dependencies: input.dependencies ? [...input.dependencies] : null }
        : {}),
    };
    const [updated] = await tx.update(projectRequirements)
      .set(values)
      .where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.id, requirementId)))
      .returning({
        id: projectRequirements.id,
        lifecycleState: projectRequirements.lifecycleState,
        objectiveId: projectRequirements.objectiveId,
        dependencies: projectRequirements.dependencies,
      });
    return updated;
  });
}

export async function renameProject(id: string, name: string) {
  const [updated] = await getDatabase().update(projects).set({ name, updatedAt: new Date() }).where(eq(projects.id, id))
    .returning({ id: projects.id, name: projects.name });
  return updated;
}

export async function updateProjectContext(id: string, input: ProjectContextUpdateInput) {
  const values = {
    updatedAt: new Date(),
    ...(Object.hasOwn(input, 'problem') ? { problem: input.problem ?? null } : {}),
    ...(Object.hasOwn(input, 'affectedPeople') ? { affectedPeople: input.affectedPeople ? [...input.affectedPeople] : null } : {}),
    ...(Object.hasOwn(input, 'assumptions') ? { assumptions: input.assumptions ? [...input.assumptions] : null } : {}),
    ...(Object.hasOwn(input, 'constraints') ? { constraints: input.constraints ? [...input.constraints] : null } : {}),
    ...(Object.hasOwn(input, 'tags') ? { tags: input.tags ? [...input.tags] : null } : {}),
    ...(Object.hasOwn(input, 'archived') ? { archivedAt: input.archived ? new Date() : null } : {}),
  };
  const [updated] = await getDatabase().update(projects).set(values).where(eq(projects.id, id)).returning({ id: projects.id });
  return updated;
}

export async function saveQuestion(project: DiscoveryProject, prompt: string) {
  const updated = addQuestion(project, { id: randomUUID(), prompt });
  const question = updated.questions[updated.questions.length - 1]!;
  await getDatabase().insert(projectQuestions).values({ id: question.id, projectId: updated.id, prompt: question.prompt, status: question.status });
  return question;
}

export async function resolveProjectQuestion(projectId: string, questionId: string, input: QuestionResolutionInput) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const now = new Date();
    const [resolved] = await tx.update(projectQuestions).set({ status: 'resolved', answer: input.answer, resolvedAt: now, updatedAt: now })
      .where(and(eq(projectQuestions.projectId, projectId), eq(projectQuestions.id, questionId), eq(projectQuestions.status, 'open')))
      .returning({ id: projectQuestions.id, prompt: projectQuestions.prompt, answer: projectQuestions.answer, resolvedAt: projectQuestions.resolvedAt });
    if (resolved) return { result: 'resolved' as const, question: {
      id: resolved.id, prompt: resolved.prompt, status: 'resolved' as const,
      answer: resolved.answer!, resolvedAt: resolved.resolvedAt!.toISOString(),
    } };
    const [existing] = await tx.select({ id: projectQuestions.id }).from(projectQuestions)
      .where(and(eq(projectQuestions.projectId, projectId), eq(projectQuestions.id, questionId))).limit(1);
    return existing ? { result: 'already_resolved' as const } : { result: 'missing' as const };
  });
}

export async function listProjectSources(projectId: string) {
  return getDatabase().select({ id: projectSources.id, title: projectSources.title, url: projectSources.url })
    .from(projectSources).where(eq(projectSources.projectId, projectId))
    .orderBy(asc(projectSources.createdAt), asc(projectSources.id));
}

export async function saveProjectSource(projectId: string, input: ProjectSourceInput) {
  const [source] = await getDatabase().insert(projectSources).values({
    projectId,
    title: input.title,
    url: input.url,
  }).returning({ id: projectSources.id, title: projectSources.title, url: projectSources.url });
  return source!;
}

export async function listProjectNotes(projectId: string) {
  return getDatabase().select({
    id: projectNotes.id,
    body: projectNotes.body,
    sourceId: projectNotes.sourceId,
    questionId: projectNotes.questionId,
  }).from(projectNotes).where(eq(projectNotes.projectId, projectId))
    .orderBy(asc(projectNotes.createdAt), asc(projectNotes.id));
}

export async function saveProjectNote(projectId: string, input: ProjectNoteInput) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    if (input.sourceId) {
      await assertProjectSource(projectId, input.sourceId, tx);
    }
    if (input.questionId) {
      const [question] = await tx.select({ id: projectQuestions.id }).from(projectQuestions)
        .where(and(eq(projectQuestions.projectId, projectId), eq(projectQuestions.id, input.questionId))).limit(1);
      if (!question) throw new Error('No se encontró una pregunta de este proyecto');
    }
    const [note] = await tx.insert(projectNotes).values({
      projectId,
      body: input.body,
      sourceId: input.sourceId ?? null,
      questionId: input.questionId ?? null,
    }).returning({ id: projectNotes.id, body: projectNotes.body, sourceId: projectNotes.sourceId, questionId: projectNotes.questionId });
    return note!;
  });
}

type QuestionLink = { id: string; prompt: string; status: 'open' | 'resolved' };

async function loadRequirementQuestionLinks(
  db: Pick<ReturnType<typeof getDatabase>, 'select'>,
  projectId: string,
  requirementIds: readonly number[],
): Promise<Map<number, QuestionLink[]>> {
  const byRequirement = new Map<number, QuestionLink[]>();
  if (!requirementIds.length) return byRequirement;

  const links = await db.select({
    requirementId: projectRequirementQuestions.requirementId,
    id: projectQuestions.id,
    prompt: projectQuestions.prompt,
    status: projectQuestions.status,
  }).from(projectRequirementQuestions)
    .innerJoin(projectQuestions, and(
      eq(projectRequirementQuestions.projectId, projectQuestions.projectId),
      eq(projectRequirementQuestions.questionId, projectQuestions.id),
    ))
    .where(and(
      eq(projectRequirementQuestions.projectId, projectId),
      inArray(projectRequirementQuestions.requirementId, [...requirementIds]),
    ))
    .orderBy(asc(projectQuestions.createdAt), asc(projectQuestions.id));

  for (const link of links) {
    const questionLinks = byRequirement.get(link.requirementId) ?? [];
    questionLinks.push({ id: link.id, prompt: link.prompt, status: link.status as 'open' | 'resolved' });
    byRequirement.set(link.requirementId, questionLinks);
  }
  return byRequirement;
}

export async function listProjectRequirements(projectId: string) {
  const db = getDatabase();
  const requirements = await db.select({
    id: projectRequirements.id,
    codeNumber: projectRequirements.codeNumber,
    statement: projectRequirements.statement,
    kind: projectRequirements.kind,
    nfrCategory: projectRequirements.nfrCategory,
    verificationMethod: projectRequirements.verificationMethod,
    sourceId: projectRequirements.sourceId,
    sourceTitle: projectSources.title,
    acceptanceCriterion: projectRequirements.acceptanceCriterion,
    criterionReviewState: projectRequirements.criterionReviewState,
    criterionReviewRevision: projectRequirements.criterionReviewRevision,
    priority: projectRequirements.priority,
    priorityRationale: projectRequirements.priorityRationale,
    priorityData: projectRequirements.priorityData,
    lifecycleState: projectRequirements.lifecycleState,
    objectiveId: projectRequirements.objectiveId,
    dependencies: projectRequirements.dependencies,
    measurements: projectRequirements.measurements,
    checklist: projectRequirements.checklist,
    customTables: projectRequirements.customTables,
    createdAt: projectRequirements.createdAt,
    updatedAt: projectRequirements.updatedAt,
  }).from(projectRequirements)
    .leftJoin(projectSources, and(eq(projectRequirements.projectId, projectSources.projectId), eq(projectRequirements.sourceId, projectSources.id)))
    .where(eq(projectRequirements.projectId, projectId))
    .orderBy(asc(projectRequirements.createdAt), asc(projectRequirements.id));
  const byRequirement = await loadRequirementQuestionLinks(db, projectId, requirements.map(({ id }) => id));
  return requirements.map((requirement) => ({ ...requirement, questionLinks: byRequirement.get(requirement.id) ?? [] }));
}

export async function readProjectExportReport(projectId: string, userId?: string | null) {
  const db = getDatabase();
  const ownerWhere = projectOwnerCondition(userId);
  return db.transaction(async (tx) => {
    const [project] = await tx.select({
      id: projects.id,
      name: projects.name,
      problem: projects.problem,
      affectedPeople: projects.affectedPeople,
      assumptions: projects.assumptions,
      constraints: projects.constraints,
      domain: projects.domain,
      methodology: projects.methodology,
      exportStandard: projects.exportStandard,
      prioritizationMethod: projects.prioritizationMethod,
      customPrioritization: projects.customPrioritization,
      writingSyntax: projects.writingSyntax,
      enabledTools: projects.enabledTools,
      glossary: projects.glossary,
      governance: projects.governance,
      tags: projects.tags,
      createdAt: projects.createdAt,
    }).from(projects)
      .where(ownerWhere ? and(eq(projects.id, projectId), ownerWhere) : eq(projects.id, projectId))
      .limit(1);
    if (!project) return undefined;

    const sources = await tx.select({ id: projectSources.id, title: projectSources.title, url: projectSources.url })
      .from(projectSources).where(eq(projectSources.projectId, projectId))
      .orderBy(asc(projectSources.createdAt), asc(projectSources.id));
    const questions = await tx.select({ id: projectQuestions.id, prompt: projectQuestions.prompt, status: projectQuestions.status, answer: projectQuestions.answer, resolvedAt: projectQuestions.resolvedAt })
      .from(projectQuestions)
      .where(eq(projectQuestions.projectId, projectId))
      .orderBy(asc(projectQuestions.createdAt), asc(projectQuestions.id));
    const rawRequirements = await tx.select({
      id: projectRequirements.id,
      codeNumber: projectRequirements.codeNumber,
      statement: projectRequirements.statement,
      kind: projectRequirements.kind,
      nfrCategory: projectRequirements.nfrCategory,
      verificationMethod: projectRequirements.verificationMethod,
      sourceId: projectRequirements.sourceId,
      sourceTitle: projectSources.title,
      sourceUrl: projectSources.url,
      acceptanceCriterion: projectRequirements.acceptanceCriterion,
      criterionReviewState: projectRequirements.criterionReviewState,
      criterionReviewRevision: projectRequirements.criterionReviewRevision,
      priority: projectRequirements.priority,
      priorityRationale: projectRequirements.priorityRationale,
      priorityData: projectRequirements.priorityData,
      lifecycleState: projectRequirements.lifecycleState,
      objectiveId: projectRequirements.objectiveId,
      dependencies: projectRequirements.dependencies,
      measurements: projectRequirements.measurements,
      checklist: projectRequirements.checklist,
      customTables: projectRequirements.customTables,
    }).from(projectRequirements)
      .leftJoin(projectSources, and(
        eq(projectRequirements.projectId, projectSources.projectId),
        eq(projectRequirements.sourceId, projectSources.id),
      ))
      .where(eq(projectRequirements.projectId, projectId))
      .orderBy(asc(projectRequirements.createdAt), asc(projectRequirements.id));

    const byRequirement = await loadRequirementQuestionLinks(tx, projectId, rawRequirements.map(({ id }) => id));
    const attachments = await tx.select({
      id: projectAttachments.id,
      requirementId: projectAttachments.requirementId,
      title: projectAttachments.title,
      fileName: projectAttachments.fileName,
      mimeType: projectAttachments.mimeType,
      sizeBytes: projectAttachments.sizeBytes,
      createdAt: projectAttachments.createdAt,
    }).from(projectAttachments)
      .where(eq(projectAttachments.projectId, projectId))
      .orderBy(asc(projectAttachments.createdAt), asc(projectAttachments.id));

    const { affectedPeople, ...projectFields } = project;
    return {
      ...projectFields,
      governance: { ...(project.governance ?? {}), stakeholders: mergeLegacyStakeholders(project.governance?.stakeholders, affectedPeople) },
      sources,
      questions,
      attachments,
      requirements: rawRequirements.map((requirement) => ({
        ...requirement,
        questionLinks: byRequirement.get(requirement.id) ?? [],
      })),
    };
  }, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}

export async function listProjectQuestions(projectId: string) {
  const questions = await getDatabase().select({ id: projectQuestions.id, prompt: projectQuestions.prompt, status: projectQuestions.status })
    .from(projectQuestions)
    .where(eq(projectQuestions.projectId, projectId))
    .orderBy(asc(projectQuestions.createdAt), asc(projectQuestions.id));
  return questions.map((question) => ({ ...question, status: question.status as 'open' | 'resolved' }));
}

export async function replaceRequirementQuestionLinks(
  projectId: string,
  requirementId: number,
  input: RequirementQuestionLinksInput,
) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const [requirement] = await tx.select({ id: projectRequirements.id })
      .from(projectRequirements)
      .where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.id, requirementId)))
      .for('update')
      .limit(1);
    if (!requirement) return undefined;

    if (input.questionIds.length) {
      const validQuestions = await tx.select({ id: projectQuestions.id }).from(projectQuestions)
        .where(and(
          eq(projectQuestions.projectId, projectId),
          inArray(projectQuestions.id, [...input.questionIds]),
        ));
      if (validQuestions.length !== input.questionIds.length) throw new Error('No se encontró una pregunta de este proyecto');
    }

    await tx.delete(projectRequirementQuestions).where(and(
      eq(projectRequirementQuestions.projectId, projectId),
      eq(projectRequirementQuestions.requirementId, requirementId),
    ));
    if (input.questionIds.length) {
      await tx.insert(projectRequirementQuestions).values(input.questionIds.map((questionId) => ({
        projectId,
        requirementId,
        questionId,
      })));
    }
    return { requirementId, questionIds: [...input.questionIds] };
  });
}

export async function saveRequirementPriority(projectId: string, requirementId: number, input: RequirementPriorityInput) {
  const isMoscow = input.category !== null;
  const [requirement] = await getDatabase().update(projectRequirements).set({
    priority: isMoscow ? input.category : null,
    priorityRationale: isMoscow ? input.rationale : null,
    priorityData: input.priorityData,
    updatedAt: new Date(),
  }).where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.id, requirementId)))
    .returning({
      id: projectRequirements.id,
      category: projectRequirements.priority,
      rationale: projectRequirements.priorityRationale,
      priorityData: projectRequirements.priorityData,
    });
  return requirement;
}

export async function saveProjectRequirement(projectId: string, input: RequirementInput) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const [allocated] = await tx.update(projects)
      .set({ nextRequirementNumber: sql`${projects.nextRequirementNumber} + 1` })
      .where(eq(projects.id, projectId))
      .returning({ nextRequirementNumber: projects.nextRequirementNumber });
    if (!allocated) return undefined;
    const codeNumber = allocated.nextRequirementNumber - 1;
    if (input.sourceId) await assertProjectSource(projectId, input.sourceId, tx);
    const [requirement] = await tx.insert(projectRequirements).values({
      projectId,
      codeNumber,
      statement: input.statement,
      kind: input.kind,
      nfrCategory: input.nfrCategory ?? null,
      verificationMethod: input.verificationMethod ?? null,
      sourceId: input.sourceId ?? null,
      acceptanceCriterion: input.acceptanceCriterion ?? null,
    }).returning({
      id: projectRequirements.id,
      codeNumber: projectRequirements.codeNumber,
      statement: projectRequirements.statement,
      kind: projectRequirements.kind,
      nfrCategory: projectRequirements.nfrCategory,
      verificationMethod: projectRequirements.verificationMethod,
      sourceId: projectRequirements.sourceId,
      acceptanceCriterion: projectRequirements.acceptanceCriterion,
    });
    return requirement!;
  });
}

export async function updateProjectRequirement(
  projectId: string,
  requirementId: number,
  input: RequirementInput,
  fields: {
    readonly kind?: boolean;
    readonly nfrCategory?: boolean;
    readonly verificationMethod?: boolean;
    readonly sourceId: boolean;
    readonly acceptanceCriterion: boolean;
  },
) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const [current] = await tx.select({
      id: projectRequirements.id,
      acceptanceCriterion: projectRequirements.acceptanceCriterion,
      criterionReviewState: projectRequirements.criterionReviewState,
      criterionReviewRevision: projectRequirements.criterionReviewRevision,
    }).from(projectRequirements)
      .where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.id, requirementId)))
      .for('update')
      .limit(1);
    if (!current) return undefined;
    if (fields.sourceId && input.sourceId) await assertProjectSource(projectId, input.sourceId, tx);
    const nextCriterion = fields.acceptanceCriterion ? input.acceptanceCriterion : current.acceptanceCriterion ?? undefined;
    const review = transitionCriterionReview({
      state: current.criterionReviewState as CriterionReviewState,
      revision: current.criterionReviewRevision,
    }, current.acceptanceCriterion, nextCriterion, input.meaningChanged);
    const [requirement] = await tx.update(projectRequirements).set({
      statement: input.statement,
      updatedAt: new Date(),
      criterionReviewState: review.state,
      criterionReviewRevision: review.revision,
      ...(fields.kind ? { kind: input.kind, ...(input.kind === 'functional' ? { nfrCategory: null } : {}) } : {}),
      ...(fields.nfrCategory ? { nfrCategory: input.nfrCategory ?? null } : {}),
      ...(fields.verificationMethod ? { verificationMethod: input.verificationMethod ?? null } : {}),
      ...(fields.sourceId ? { sourceId: input.sourceId ?? null } : {}),
      ...(fields.acceptanceCriterion ? { acceptanceCriterion: input.acceptanceCriterion ?? null } : {}),
    }).where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.id, requirementId)))
      .returning({
        id: projectRequirements.id,
        statement: projectRequirements.statement,
        kind: projectRequirements.kind,
        nfrCategory: projectRequirements.nfrCategory,
        verificationMethod: projectRequirements.verificationMethod,
        sourceId: projectRequirements.sourceId,
        acceptanceCriterion: projectRequirements.acceptanceCriterion,
      });
    return requirement;
  });
}

export async function confirmCriterionReview(projectId: string, requirementId: number, revision: number) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const [confirmed] = await tx.update(projectRequirements).set({
      criterionReviewState: 'reviewed',
    }).where(and(
      eq(projectRequirements.projectId, projectId),
      eq(projectRequirements.id, requirementId),
      eq(projectRequirements.criterionReviewState, 'pending'),
      eq(projectRequirements.criterionReviewRevision, revision),
      sql`${projectRequirements.acceptanceCriterion} IS NOT NULL`,
    )).returning({ id: projectRequirements.id, criterionReviewState: projectRequirements.criterionReviewState });
    if (confirmed) return { result: 'confirmed' as const, requirement: confirmed };
    const [existing] = await tx.select({ id: projectRequirements.id }).from(projectRequirements)
      .where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.id, requirementId))).limit(1);
    return existing ? { result: 'stale' as const } : { result: 'missing' as const };
  });
}

async function assertProjectSource(projectId: string, sourceId: string, db = getDatabase()) {
  const [source] = await db.select({ id: projectSources.id }).from(projectSources)
    .where(and(eq(projectSources.projectId, projectId), eq(projectSources.id, sourceId))).limit(1);
  if (!source) throw new Error('No se encontró una fuente de este proyecto');
}

export async function deleteProject(projectId: string) {
  const db = getDatabase();
  const outcome = await db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: projects.id }).from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!existing) return undefined;
    // Delete child tables in dependency order so composite FKs without ON DELETE CASCADE never block deletion
    const removedAttachments = await tx
      .delete(projectAttachments)
      .where(eq(projectAttachments.projectId, projectId))
      .returning({ storageKey: projectAttachments.storageKey });
    await tx.delete(projectRequirementQuestions).where(eq(projectRequirementQuestions.projectId, projectId));
    await tx.delete(projectNotes).where(eq(projectNotes.projectId, projectId));
    await tx.delete(projectRequirements).where(eq(projectRequirements.projectId, projectId));
    await tx.delete(projectQuestions).where(eq(projectQuestions.projectId, projectId));
    await tx.delete(projectSources).where(eq(projectSources.projectId, projectId));
    const [deleted] = await tx.delete(projects)
      .where(eq(projects.id, projectId))
      .returning({ id: projects.id });
    return {
      deleted,
      storageKeys: removedAttachments
        .map((a) => a.storageKey)
        .filter((k): k is string => Boolean(k)),
    };
  });
  if (!outcome) return undefined;
  if (outcome.storageKeys.length > 0) {
    await Promise.all(outcome.storageKeys.map((key) => deleteObjectFromR2(key)));
  }
  return outcome.deleted;
}

export async function reopenProjectQuestion(projectId: string, questionId: string) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const [reopened] = await tx.update(projectQuestions)
      .set({ status: 'open', answer: null, resolvedAt: null, updatedAt: new Date() })
      .where(and(
        eq(projectQuestions.projectId, projectId),
        eq(projectQuestions.id, questionId),
        eq(projectQuestions.status, 'resolved'),
      ))
      .returning({ id: projectQuestions.id, prompt: projectQuestions.prompt, status: projectQuestions.status });
    if (reopened) return { result: 'reopened' as const, question: reopened };
    const [existing] = await tx.select({ id: projectQuestions.id }).from(projectQuestions)
      .where(and(eq(projectQuestions.projectId, projectId), eq(projectQuestions.id, questionId))).limit(1);
    return existing ? { result: 'already_open' as const } : { result: 'missing' as const };
  });
}

export async function updateProjectQuestion(projectId: string, questionId: string, prompt: string) {
  const [updated] = await getDatabase().update(projectQuestions)
    .set({ prompt, updatedAt: new Date() })
    .where(and(eq(projectQuestions.projectId, projectId), eq(projectQuestions.id, questionId)))
    .returning({ id: projectQuestions.id, prompt: projectQuestions.prompt, status: projectQuestions.status });
  return updated;
}

export async function deleteProjectQuestion(projectId: string, questionId: string) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: projectQuestions.id }).from(projectQuestions)
      .where(and(eq(projectQuestions.projectId, projectId), eq(projectQuestions.id, questionId))).limit(1);
    if (!existing) return { result: 'missing' as const };

    const noteRef = await tx.select({ id: projectNotes.id }).from(projectNotes)
      .where(and(eq(projectNotes.projectId, projectId), eq(projectNotes.questionId, questionId))).limit(1);
    const reqRef = await tx.select({ requirementId: projectRequirementQuestions.requirementId }).from(projectRequirementQuestions)
      .where(and(eq(projectRequirementQuestions.projectId, projectId), eq(projectRequirementQuestions.questionId, questionId))).limit(1);
    if (noteRef.length > 0 || reqRef.length > 0) {
      return { result: 'in_use' as const };
    }

    await tx.delete(projectQuestions)
      .where(and(eq(projectQuestions.projectId, projectId), eq(projectQuestions.id, questionId)));
    return { result: 'deleted' as const };
  });
}

export async function updateProjectSource(projectId: string, sourceId: string, input: ProjectSourceInput) {
  const [updated] = await getDatabase().update(projectSources)
    .set({ title: input.title, url: input.url, updatedAt: new Date() })
    .where(and(eq(projectSources.projectId, projectId), eq(projectSources.id, sourceId)))
    .returning({ id: projectSources.id, title: projectSources.title, url: projectSources.url });
  return updated;
}

export async function deleteProjectSource(projectId: string, sourceId: string) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: projectSources.id }).from(projectSources)
      .where(and(eq(projectSources.projectId, projectId), eq(projectSources.id, sourceId))).limit(1);
    if (!existing) return { result: 'missing' as const };

    const noteRef = await tx.select({ id: projectNotes.id }).from(projectNotes)
      .where(and(eq(projectNotes.projectId, projectId), eq(projectNotes.sourceId, sourceId))).limit(1);
    const reqRef = await tx.select({ id: projectRequirements.id }).from(projectRequirements)
      .where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.sourceId, sourceId))).limit(1);
    if (noteRef.length > 0 || reqRef.length > 0) {
      return { result: 'in_use' as const };
    }

    await tx.delete(projectSources)
      .where(and(eq(projectSources.projectId, projectId), eq(projectSources.id, sourceId)));
    return { result: 'deleted' as const };
  });
}

export async function updateProjectNote(projectId: string, noteId: string, input: ProjectNoteInput) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    if (input.sourceId) await assertProjectSource(projectId, input.sourceId, tx);
    if (input.questionId) {
      const [question] = await tx.select({ id: projectQuestions.id }).from(projectQuestions)
        .where(and(eq(projectQuestions.projectId, projectId), eq(projectQuestions.id, input.questionId))).limit(1);
      if (!question) throw new Error('No se encontró una pregunta de este proyecto');
    }
    const [updated] = await tx.update(projectNotes)
      .set({
        body: input.body,
        sourceId: input.sourceId ?? null,
        questionId: input.questionId ?? null,
        updatedAt: new Date(),
      })
      .where(and(eq(projectNotes.projectId, projectId), eq(projectNotes.id, noteId)))
      .returning({ id: projectNotes.id, body: projectNotes.body, sourceId: projectNotes.sourceId, questionId: projectNotes.questionId });
    return updated;
  });
}

export async function deleteProjectNote(projectId: string, noteId: string) {
  const [deleted] = await getDatabase().delete(projectNotes)
    .where(and(eq(projectNotes.projectId, projectId), eq(projectNotes.id, noteId)))
    .returning({ id: projectNotes.id });
  return deleted;
}

export async function deleteProjectRequirement(projectId: string, requirementId: number) {
  const [deleted] = await getDatabase().delete(projectRequirements)
    .where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.id, requirementId)))
    .returning({ id: projectRequirements.id });
  return deleted;
}

export async function saveRequirementBlocks(
  projectId: string,
  requirementId: number,
  input: RequirementBlocksInput,
) {
  const values = {
    updatedAt: new Date(),
    ...(Object.hasOwn(input, 'measurements') ? { measurements: input.measurements ? [...input.measurements] : null } : {}),
    ...(Object.hasOwn(input, 'checklist') ? { checklist: input.checklist ? [...input.checklist] : null } : {}),
    ...(Object.hasOwn(input, 'customTables')
      ? {
          customTables: input.customTables
            ? input.customTables.map((t) => ({
                id: t.id,
                title: t.title,
                columns: [...t.columns],
                rows: t.rows.map((r) => [...r]),
              }))
            : null,
        }
      : {}),
  };
  const [updated] = await getDatabase().update(projectRequirements)
    .set(values)
    .where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.id, requirementId)))
    .returning({
      id: projectRequirements.id,
      measurements: projectRequirements.measurements,
      checklist: projectRequirements.checklist,
      customTables: projectRequirements.customTables,
    });
  return updated;
}

export async function listProjectAttachments(projectId: string) {
  return getDatabase().select({
    id: projectAttachments.id,
    requirementId: projectAttachments.requirementId,
    title: projectAttachments.title,
    fileName: projectAttachments.fileName,
    mimeType: projectAttachments.mimeType,
    sizeBytes: projectAttachments.sizeBytes,
    createdAt: projectAttachments.createdAt,
  }).from(projectAttachments)
    .where(eq(projectAttachments.projectId, projectId))
    .orderBy(asc(projectAttachments.createdAt), asc(projectAttachments.id));
}

export async function saveProjectAttachment(
  projectId: string,
  input: {
    readonly requirementId?: number;
    readonly title: string;
    readonly fileName: string;
    readonly mimeType: string;
    readonly sizeBytes: number;
    readonly dataBase64: string;
    readonly storageKey?: string | null;
  },
) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const [project] = await tx.select({ id: projects.id }).from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return { result: 'missing_project' as const };
    if (input.requirementId !== undefined) {
      const [req] = await tx.select({ id: projectRequirements.id }).from(projectRequirements)
        .where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.id, input.requirementId)))
        .limit(1);
      if (!req) return { result: 'missing_requirement' as const };
    }
    const [saved] = await tx.insert(projectAttachments).values({
      projectId,
      requirementId: input.requirementId ?? null,
      title: input.title,
      fileName: input.fileName,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      dataBase64: input.dataBase64,
      storageKey: input.storageKey ?? null,
    }).returning({
      id: projectAttachments.id,
      requirementId: projectAttachments.requirementId,
      title: projectAttachments.title,
      fileName: projectAttachments.fileName,
      mimeType: projectAttachments.mimeType,
      sizeBytes: projectAttachments.sizeBytes,
      createdAt: projectAttachments.createdAt,
    });
    return { result: 'saved' as const, attachment: saved! };
  });
}

export async function readProjectAttachmentBinary(projectId: string, attachmentId: string) {
  const [row] = await getDatabase().select({
    id: projectAttachments.id,
    title: projectAttachments.title,
    fileName: projectAttachments.fileName,
    mimeType: projectAttachments.mimeType,
    sizeBytes: projectAttachments.sizeBytes,
    dataBase64: projectAttachments.dataBase64,
    storageKey: projectAttachments.storageKey,
  }).from(projectAttachments)
    .where(and(eq(projectAttachments.projectId, projectId), eq(projectAttachments.id, attachmentId)))
    .limit(1);
  return row;
}

export async function deleteProjectAttachment(projectId: string, attachmentId: string) {
  const [deleted] = await getDatabase().delete(projectAttachments)
    .where(and(eq(projectAttachments.projectId, projectId), eq(projectAttachments.id, attachmentId)))
    .returning({ id: projectAttachments.id, storageKey: projectAttachments.storageKey });
  if (deleted?.storageKey) {
    await deleteObjectFromR2(deleted.storageKey);
  }
  return deleted;
}

export async function seedExampleProject(userId: string | null = null) {
  const db = getDatabase();
  const ownerWhere = projectOwnerCondition(userId);
  return db.transaction(async (tx) => {
    const [existingExample] = await tx.select({ id: projects.id, name: projects.name })
      .from(projects)
      .where(
        ownerWhere
          ? and(eq(projects.name, 'Préstamo de equipos de laboratorio'), ownerWhere)
          : eq(projects.name, 'Préstamo de equipos de laboratorio'),
      )
      .limit(1);
    if (existingExample) return existingExample;

    const projectId = randomUUID();
    const [savedProject] = await tx.insert(projects).values({
      id: projectId,
      userId,
      name: 'Préstamo de equipos de laboratorio',
      problem: 'Los estudiantes necesitan una forma predecible de reservar cámaras y micrófonos compartidos del laboratorio para planificar sus entregas académicas sin choques de horario.',
      governance: {
        stakeholders: mergeLegacyStakeholders([], ['Estudiantes de medios audiovisuales', 'Personal técnico del laboratorio', 'Docentes de taller']),
      },
      assumptions: [
        'Los estudiantes ya cuentan con carné o correo institucional activo.',
        'El laboratorio mantiene actualizado su inventario físico diario.',
      ],
      constraints: [
        'Debe operar en navegadores de escritorio y móvil del campus sin instalar apps nativas.',
        'Las devoluciones deben respetar el horario del laboratorio (08:00 a 18:00).',
      ],
      nextRequirementNumber: 5,
    }).returning({ id: projects.id, name: projects.name });

    const [policySource, interviewSource] = await tx.insert(projectSources).values([
      {
        projectId,
        title: 'Reglamento de préstamo del laboratorio',
        url: 'https://campus.ejemplo.edu/laboratorio/politica-prestamo',
      },
      {
        projectId,
        title: 'Notas de entrevista con personal técnico',
        url: 'https://campus.ejemplo.edu/laboratorio/entrevista-staff',
      },
    ]).returning({ id: projectSources.id });

    const openQuestionId = randomUUID();
    const resolvedQuestionId = randomUUID();
    await tx.insert(projectQuestions).values([
      {
        id: openQuestionId,
        projectId,
        prompt: '¿Puede un estudiante modificar una reserva ya aprobada sin cancelar primero?',
        status: 'open',
      },
      {
        id: resolvedQuestionId,
        projectId,
        prompt: '¿Las reservas se confirman de inmediato o requieren aprobación del laboratorio?',
        status: 'resolved',
        answer: 'El personal confirmó que las solicitudes quedan pendientes de aprobación técnica antes del retiro.',
        resolvedAt: new Date(),
      },
    ]);

    await tx.insert(projectNotes).values([
      {
        projectId,
        body: 'El reglamento exige devolver el equipo antes de las 18:00 del mismo día hábil.',
        sourceId: policySource!.id,
      },
      {
        projectId,
        body: 'Pendiente validar con coordinación cómo manejar cambios de fecha sobre reservas ya aprobadas.',
        sourceId: interviewSource!.id,
        questionId: openQuestionId,
      },
    ]);

    const [req1, req2] = await tx.insert(projectRequirements).values([
      {
        projectId,
        codeNumber: 1,
        statement: 'Un estudiante puede solicitar el préstamo de una cámara para una fecha disponible.',
        verificationMethod: 'test',
        sourceId: policySource!.id,
        acceptanceCriterion: 'Dado un equipo disponible y una fecha válida, cuando el estudiante envía la solicitud, entonces el sistema registra el pedido como pendiente de aprobación del laboratorio.',
        criterionReviewState: 'reviewed',
        criterionReviewRevision: 1,
        priority: 'must',
        priorityRationale: 'Es el flujo principal del sistema; sin solicitudes ordenadas persisten los choques de equipos.',
      },
      {
        projectId,
        codeNumber: 2,
        statement: 'El personal técnico puede aprobar o rechazar solicitudes con un motivo visible para el estudiante.',
        verificationMethod: 'demonstration',
        sourceId: interviewSource!.id,
        acceptanceCriterion: 'Dada una solicitud pendiente, cuando el técnico la rechaza indicando un motivo, entonces el estudiante ve el estado y la razón en su historial.',
        criterionReviewState: 'pending',
        criterionReviewRevision: 1,
        priority: 'should',
        priorityRationale: 'Reduce correos manuales y aclara por qué se reprograma un préstamo.',
      },
      {
        projectId,
        codeNumber: 3,
        statement: 'Un estudiante puede reprogramar una reserva existente antes de la hora de retiro.',
        kind: 'functional',
        sourceId: null,
        acceptanceCriterion: null,
        criterionReviewState: 'not_requested',
        criterionReviewRevision: 0,
        priority: null,
        priorityRationale: null,
      },
      {
        projectId,
        codeNumber: 4,
        statement: 'La consulta de disponibilidad de equipos debe responder en menos de 2 segundos para 50 estudiantes simultáneos.',
        kind: 'non_functional',
        nfrCategory: 'performance',
        verificationMethod: 'test',
        sourceId: policySource!.id,
        acceptanceCriterion: 'Dado un pico de 50 consultas simultáneas de disponibilidad, cuando un estudiante filtra por fecha, entonces el calendario responde en menos de 2 segundos.',
        criterionReviewState: 'not_requested',
        criterionReviewRevision: 0,
        priority: 'could',
        priorityRationale: 'Mejora la experiencia en semanas de entregas finales sin bloquear el flujo mínimo.',
      },
    ]).returning({ id: projectRequirements.id });

    await tx.insert(projectRequirementQuestions).values([
      { projectId, requirementId: req1!.id, questionId: resolvedQuestionId },
      { projectId, requirementId: req2!.id, questionId: openQuestionId },
    ]);

    return savedProject!;
  });
}

export async function importProjectFromPayload(
  parsed: ParsedProjectImport,
  userId: string | null = null,
) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const [savedProject] = await tx
      .insert(projects)
      .values({
        userId,
        name: parsed.project.name,
        problem: parsed.project.problem ?? null,
        affectedPeople: parsed.project.affectedPeople ? [...parsed.project.affectedPeople] : null,
        assumptions: parsed.project.assumptions ? [...parsed.project.assumptions] : null,
        constraints: parsed.project.constraints ? [...parsed.project.constraints] : null,
        domain: parsed.project.domain,
        methodology: parsed.project.methodology,
        exportStandard: parsed.project.exportStandard,
        prioritizationMethod: parsed.project.prioritizationMethod,
        customPrioritization: parsed.project.customPrioritization ?? null,
        writingSyntax: parsed.project.writingSyntax,
        enabledTools: parsed.project.enabledTools,
        tags: parsed.project.tags ? [...parsed.project.tags] : null,
        glossary: parsed.project.glossary ? [...parsed.project.glossary] : null,
        governance: parsed.project.governance ?? null,
        nextRequirementNumber: parsed.requirements.length + 1,
      })
      .returning({ id: projects.id, name: projects.name, createdAt: projects.createdAt });

    const projectId = savedProject!.id;

    const insertedSourceIds: string[] = [];
    for (const src of parsed.sources) {
      const [row] = await tx
        .insert(projectSources)
        .values({ projectId, title: src.title, url: src.url })
        .returning({ id: projectSources.id });
      insertedSourceIds.push(row!.id);
    }

    const insertedQuestionIds: string[] = [];
    for (const q of parsed.questions) {
      const [row] = await tx
        .insert(projectQuestions)
        .values({
          projectId,
          prompt: q.prompt,
          status: q.answer ? 'resolved' : 'open',
          answer: q.answer ?? null,
          resolvedAt: q.answer ? new Date() : null,
        })
        .returning({ id: projectQuestions.id });
      insertedQuestionIds.push(row!.id);
    }

    for (const note of parsed.notes) {
      await tx.insert(projectNotes).values({
        projectId,
        body: note.body,
        sourceId: note.sourceIndex !== undefined ? (insertedSourceIds[note.sourceIndex] ?? null) : null,
        questionId: note.questionIndex !== undefined ? (insertedQuestionIds[note.questionIndex] ?? null) : null,
      });
    }

    for (let idx = 0; idx < parsed.requirements.length; idx++) {
      const req = parsed.requirements[idx]!;
      const [savedReq] = await tx
        .insert(projectRequirements)
        .values({
          projectId,
          codeNumber: idx + 1,
          statement: req.statement,
          kind: req.kind,
          nfrCategory: req.nfrCategory ?? null,
          verificationMethod: req.verificationMethod ?? null,
          lifecycleState: req.lifecycleState,
          sourceId: req.sourceIndex !== undefined ? (insertedSourceIds[req.sourceIndex] ?? null) : null,
          acceptanceCriterion: req.acceptanceCriterion ?? null,
          criterionReviewState: 'not_requested',
          criterionReviewRevision: 0,
          priority: req.priority ?? null,
          priorityRationale: req.priorityRationale ?? null,
          priorityData: req.priorityData ?? null,
          measurements: req.measurements ? [...req.measurements] : null,
          checklist: req.checklist ? [...req.checklist] : null,
          customTables: req.customTables ? [...req.customTables] : null,
        })
        .returning({ id: projectRequirements.id });

      if (req.questionIndexes.length > 0) {
        const links = req.questionIndexes
          .map((qIdx) => insertedQuestionIds[qIdx])
          .filter((qid): qid is string => Boolean(qid))
          .map((questionId) => ({ projectId, requirementId: savedReq!.id, questionId }));
        if (links.length > 0) {
          await tx.insert(projectRequirementQuestions).values(links);
        }
      }
    }

    return {
      id: savedProject!.id,
      name: savedProject!.name,
      counts: {
        sources: insertedSourceIds.length,
        questions: insertedQuestionIds.length,
        notes: parsed.notes.length,
        requirements: parsed.requirements.length,
      },
    };
  });
}
