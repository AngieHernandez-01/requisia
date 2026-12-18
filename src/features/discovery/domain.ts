export interface OpenProjectQuestion {
  readonly id: string;
  readonly prompt: string;
  readonly status: 'open';
}

export interface ResolvedProjectQuestion {
  readonly id: string;
  readonly prompt: string;
  readonly status: 'resolved';
  readonly answer: string;
  readonly resolvedAt: string;
}

export type ProjectQuestion = OpenProjectQuestion | ResolvedProjectQuestion;

export interface DiscoveryProject {
  readonly id: string;
  readonly problem?: string;
  readonly affectedPeople?: readonly string[];
  readonly questions: readonly ProjectQuestion[];
}

export interface CreateProjectInput {
  readonly id: string;
  readonly problem?: string;
  readonly affectedPeople?: readonly string[];
}

export interface AddQuestionInput {
  readonly id: string;
  readonly prompt: string;
}

function normalizedId(value: string, label: string): string {
  const id = value.trim();
  if (id.length === 0) {
    throw new Error(`${label} ID must not be blank`);
  }
  return id;
}

export function createProject(input: CreateProjectInput): DiscoveryProject {
  const project: DiscoveryProject = {
    id: normalizedId(input.id, 'Project'),
    ...(input.problem === undefined ? {} : { problem: input.problem }),
    ...(input.affectedPeople === undefined
      ? {}
      : { affectedPeople: [...input.affectedPeople] }),
    questions: [],
  };
  return project;
}

export function addQuestion(
  project: DiscoveryProject,
  input: AddQuestionInput,
): DiscoveryProject {
  const id = normalizedId(input.id, 'Question');
  if (input.prompt.trim().length === 0) {
    throw new Error('Question prompt must not be blank');
  }
  if (project.questions.some((question) => question.id.trim() === id)) {
    throw new Error(`Duplicate question ID: ${id}`);
  }

  return {
    ...project,
    ...(project.affectedPeople === undefined
      ? {}
      : { affectedPeople: [...project.affectedPeople] }),
    questions: [
      ...project.questions,
      { id, prompt: input.prompt, status: 'open' as const },
    ],
  };
}
