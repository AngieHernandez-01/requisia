import assert from 'node:assert/strict';
import test from 'node:test';
import { addQuestion, createProject } from './domain.ts';

test('creates a project when problem context and affected people are not known yet', () => {
  const project = createProject({ id: '  project-1  ' });

  assert.deepEqual(project, {
    id: 'project-1',
    questions: [],
  });
});

test('preserves supplied context without inventing missing values or questions', () => {
  const project = createProject({
    id: 'project-2',
    problem: 'Students lose track of evidence.',
    affectedPeople: ['Students', 'Advisors'],
  });

  assert.deepEqual(project, {
    id: 'project-2',
    problem: 'Students lose track of evidence.',
    affectedPeople: ['Students', 'Advisors'],
    questions: [],
  });
});

test('adds an unanswered question with its stable ID without mutating the prior project', () => {
  const original = createProject({ id: 'project-3', problem: 'Known problem.' });
  const updated = addQuestion(original, {
    id: ' question-1 ',
    prompt: 'Which evidence sources are available?',
  });

  assert.deepEqual(updated.questions, [
    { id: 'question-1', prompt: 'Which evidence sources are available?', status: 'open' },
  ]);
  assert.deepEqual(original.questions, []);
  assert.notEqual(updated, original);
  assert.equal('answer' in updated.questions[0]!, false);
});

test('rejects blank project IDs, question IDs, and question prompts', () => {
  assert.throws(() => createProject({ id: '   ' }), /project ID/i);
  const project = createProject({ id: 'project-4' });
  assert.throws(() => addQuestion(project, { id: '   ', prompt: 'A question?' }), /question ID/i);
  assert.throws(() => addQuestion(project, { id: 'question-2', prompt: '   ' }), /prompt/i);
});

test('rejects duplicate question IDs after trimming', () => {
  const withQuestion = addQuestion(createProject({ id: 'project-5' }), {
    id: 'question-3',
    prompt: 'First question?',
  });

  assert.throws(
    () => addQuestion(withQuestion, { id: ' question-3 ', prompt: 'Duplicate question?' }),
    /duplicate question ID/i,
  );
});
