import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { addQuestion, createProject, type DiscoveryProject } from './domain.ts';
import { getDatabase } from './database.ts';
import { projectNotes, projectQuestions, projectRequirementQuestions, projectRequirements, projectSources, projects } from './schema.ts';
import { transitionCriterionReview, type CriterionReviewState, type ProjectContextUpdateInput, type ProjectFormInput, type ProjectNoteInput, type ProjectSourceInput, type QuestionResolutionInput, type RequirementInput, type RequirementPriorityInput, type RequirementQuestionLinksInput } from './web.ts';

export async function listProjects() {
  return getDatabase().select({ id: projects.id, name: projects.name, createdAt: projects.createdAt })
    .from(projects).orderBy(asc(projects.createdAt), asc(projects.id));
}

export async function listProjectSummaries() {
  return getDatabase().select({
    id: projects.id,
    name: projects.name,
    createdAt: projects.createdAt,
    openQuestionCount: sql<number>`count(${projectQuestions.id}) FILTER (WHERE ${projectQuestions.status} = 'open')`.mapWith(Number),
  })
    .from(projects)
    .leftJoin(projectQuestions, eq(projects.id, projectQuestions.projectId))
    .groupBy(projects.id)
    .orderBy(desc(projects.createdAt), desc(projects.id));
}

export async function saveProject(input: ProjectFormInput) {
  const id = randomUUID();
  const project = createProject({ id, ...(input.problem ? { problem: input.problem } : {}), ...(input.affectedPeople ? { affectedPeople: input.affectedPeople } : {}) });
  const [saved] = await getDatabase().insert(projects).values({
    id: project.id, name: input.name, problem: project.problem ?? null,
    affectedPeople: project.affectedPeople ? [...project.affectedPeople] : null,
  }).returning({ id: projects.id, name: projects.name });
  return saved!;
}

export async function readProject(id: string): Promise<(DiscoveryProject & { name: string; createdAt: Date }) | undefined> {
  const db = getDatabase();
  const [row] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!row) return undefined;
  const rows = await db.select().from(projectQuestions).where(eq(projectQuestions.projectId, id))
    .orderBy(asc(projectQuestions.createdAt), asc(projectQuestions.id));
  return {
    ...createProject({ id: row.id, ...(row.problem === null ? {} : { problem: row.problem }), ...(row.affectedPeople === null ? {} : { affectedPeople: row.affectedPeople }) }),
    name: row.name,
    createdAt: row.createdAt,
    questions: rows.map((question) => question.status === 'resolved' && question.answer && question.resolvedAt
      ? { id: question.id, prompt: question.prompt, status: 'resolved' as const, answer: question.answer, resolvedAt: question.resolvedAt.toISOString() }
      : { id: question.id, prompt: question.prompt, status: 'open' as const }),
  };
}

export async function updateProjectContext(id: string, input: ProjectContextUpdateInput) {
  const values = {
    ...(Object.hasOwn(input, 'problem') ? { problem: input.problem ?? null } : {}),
    ...(Object.hasOwn(input, 'affectedPeople') ? { affectedPeople: input.affectedPeople ? [...input.affectedPeople] : null } : {}),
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
    const [resolved] = await tx.update(projectQuestions).set({ status: 'resolved', answer: input.answer, resolvedAt: now })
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
  if (input.sourceId) {
    const [source] = await db.select({ id: projectSources.id }).from(projectSources)
      .where(sql`${projectSources.projectId} = ${projectId} AND ${projectSources.id} = ${input.sourceId}`).limit(1);
    if (!source) throw new Error('No se encontró una fuente de este proyecto');
  }
  if (input.questionId) {
    const [question] = await db.select({ id: projectQuestions.id }).from(projectQuestions)
      .where(sql`${projectQuestions.projectId} = ${projectId} AND ${projectQuestions.id} = ${input.questionId}`).limit(1);
    if (!question) throw new Error('No se encontró una pregunta de este proyecto');
  }
  const [note] = await db.insert(projectNotes).values({
    projectId,
    body: input.body,
    sourceId: input.sourceId ?? null,
    questionId: input.questionId ?? null,
  }).returning({ id: projectNotes.id, body: projectNotes.body, sourceId: projectNotes.sourceId, questionId: projectNotes.questionId });
  return note!;
}

export async function listProjectRequirements(projectId: string) {
  const db = getDatabase();
  const requirements = await db.select({
    id: projectRequirements.id,
    statement: projectRequirements.statement,
    sourceId: projectRequirements.sourceId,
    sourceTitle: projectSources.title,
    acceptanceCriterion: projectRequirements.acceptanceCriterion,
    criterionReviewState: projectRequirements.criterionReviewState,
    criterionReviewRevision: projectRequirements.criterionReviewRevision,
    priority: projectRequirements.priority,
    priorityRationale: projectRequirements.priorityRationale,
    createdAt: projectRequirements.createdAt,
    updatedAt: projectRequirements.updatedAt,
  }).from(projectRequirements)
    .leftJoin(projectSources, and(eq(projectRequirements.projectId, projectSources.projectId), eq(projectRequirements.sourceId, projectSources.id)))
    .where(eq(projectRequirements.projectId, projectId))
    .orderBy(asc(projectRequirements.createdAt), asc(projectRequirements.id));
  if (!requirements.length) return requirements.map((requirement) => ({ ...requirement, questionLinks: [] as Array<{ id: string; prompt: string; status: string }> }));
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
    .where(and(eq(projectRequirementQuestions.projectId, projectId), inArray(projectRequirementQuestions.requirementId, requirements.map(({ id }) => id))))
    .orderBy(asc(projectQuestions.createdAt), asc(projectQuestions.id));
  const byRequirement = new Map<number, Array<{ id: string; prompt: string; status: string }>>();
  for (const link of links) {
    const questionLinks = byRequirement.get(link.requirementId) ?? [];
    questionLinks.push({ id: link.id, prompt: link.prompt, status: link.status as 'open' | 'resolved' });
    byRequirement.set(link.requirementId, questionLinks);
  }
  return requirements.map((requirement) => ({ ...requirement, questionLinks: byRequirement.get(requirement.id) ?? [] }));
}

export async function readProjectExportReport(projectId: string) {
  const db = getDatabase();
  return db.transaction(async (tx) => {
    const [project] = await tx.select({
      id: projects.id,
      name: projects.name,
      problem: projects.problem,
      affectedPeople: projects.affectedPeople,
      createdAt: projects.createdAt,
    }).from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return undefined;

    const [sources, questions, rawRequirements] = await Promise.all([
      tx.select({ id: projectSources.id, title: projectSources.title, url: projectSources.url })
        .from(projectSources).where(eq(projectSources.projectId, projectId))
        .orderBy(asc(projectSources.createdAt), asc(projectSources.id)),
      tx.select({ id: projectQuestions.id, prompt: projectQuestions.prompt, status: projectQuestions.status, answer: projectQuestions.answer, resolvedAt: projectQuestions.resolvedAt })
        .from(projectQuestions)
        .where(eq(projectQuestions.projectId, projectId))
        .orderBy(asc(projectQuestions.createdAt), asc(projectQuestions.id)),
      tx.select({
        id: projectRequirements.id,
        statement: projectRequirements.statement,
        sourceId: projectRequirements.sourceId,
        sourceTitle: projectSources.title,
        sourceUrl: projectSources.url,
        acceptanceCriterion: projectRequirements.acceptanceCriterion,
        criterionReviewState: projectRequirements.criterionReviewState,
        criterionReviewRevision: projectRequirements.criterionReviewRevision,
        priority: projectRequirements.priority,
        priorityRationale: projectRequirements.priorityRationale,
      }).from(projectRequirements)
        .leftJoin(projectSources, and(
          eq(projectRequirements.projectId, projectSources.projectId),
          eq(projectRequirements.sourceId, projectSources.id),
        ))
        .where(eq(projectRequirements.projectId, projectId))
        .orderBy(asc(projectRequirements.createdAt), asc(projectRequirements.id)),
    ]);

    const links = rawRequirements.length ? await tx.select({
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
        inArray(projectRequirementQuestions.requirementId, rawRequirements.map(({ id }) => id)),
      ))
      .orderBy(asc(projectQuestions.createdAt), asc(projectQuestions.id)) : [];
    const byRequirement = new Map<number, Array<{ id: string; prompt: string; status: string }>>();
    for (const link of links) {
      const linked = byRequirement.get(link.requirementId) ?? [];
      linked.push({ id: link.id, prompt: link.prompt, status: link.status as 'open' | 'resolved' });
      byRequirement.set(link.requirementId, linked);
    }

    return {
      ...project,
      sources,
      questions,
      requirements: rawRequirements.map((requirement) => ({
        ...requirement,
        questionLinks: byRequirement.get(requirement.id) ?? [],
      })),
    };
  }, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}

export async function listOpenProjectQuestions(projectId: string) {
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
  const [requirement] = await getDatabase().update(projectRequirements).set({
    priority: input.category,
    priorityRationale: input.rationale,
    updatedAt: new Date(),
  }).where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.id, requirementId)))
    .returning({ id: projectRequirements.id, category: projectRequirements.priority, rationale: projectRequirements.priorityRationale });
  return requirement;
}

export async function saveProjectRequirement(projectId: string, input: RequirementInput) {
  const db = getDatabase();
  const [project] = await db.select({ id: projects.id }).from(projects).where(eq(projects.id, projectId)).limit(1);
  if (!project) return undefined;
  if (input.sourceId) await assertProjectSource(projectId, input.sourceId);
  const [requirement] = await db.insert(projectRequirements).values({
    projectId,
    statement: input.statement,
    sourceId: input.sourceId ?? null,
    acceptanceCriterion: input.acceptanceCriterion ?? null,
  }).returning({
    id: projectRequirements.id,
    statement: projectRequirements.statement,
    sourceId: projectRequirements.sourceId,
    acceptanceCriterion: projectRequirements.acceptanceCriterion,
  });
  return requirement!;
}

export async function updateProjectRequirement(
  projectId: string,
  requirementId: number,
  input: RequirementInput,
  fields: { readonly sourceId: boolean; readonly acceptanceCriterion: boolean },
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
      ...(fields.sourceId ? { sourceId: input.sourceId ?? null } : {}),
      ...(fields.acceptanceCriterion ? { acceptanceCriterion: input.acceptanceCriterion ?? null } : {}),
    }).where(and(eq(projectRequirements.projectId, projectId), eq(projectRequirements.id, requirementId)))
      .returning({
        id: projectRequirements.id,
        statement: projectRequirements.statement,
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
