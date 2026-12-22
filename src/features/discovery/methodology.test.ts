import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMarkdownReport, outOfScopeRequirements, reportSections } from './export.ts';
import { mergeLegacyStakeholders } from './governance.ts';
import { methodologyProcess, buildProcessSignals, requirementMissing } from './methodology.ts';
import { currentPriorityData, sortByPriority, stalePriorityLabel } from './templates.ts';

const bare = { sourceId: null, acceptanceCriterion: null, verificationMethod: null, priority: null, priorityData: null };

test('each methodology asks for what it really needs before a requirement is ready', () => {
  const ctx = (methodology: string) => ({ methodology, prioritizationMethod: 'moscow', enabledTools: null }) as Parameters<typeof requirementMissing>[1];
  assert.deepEqual(requirementMissing(bare, ctx('scrum')), ['criterio', 'prioridad']);
  assert.deepEqual(requirementMissing(bare, ctx('kanban')), ['criterio']);
  assert.deepEqual(requirementMissing(bare, ctx('predictive')), ['fuente', 'criterio', 'método de verificación']);
  assert.deepEqual(requirementMissing(bare, ctx('volere')), ['fuente', 'Fit Criterion', 'prioridad']);
  assert.deepEqual(requirementMissing(bare, ctx('none')), []);
  // With prioritization off, nobody is asked for a priority.
  assert.deepEqual(requirementMissing(bare, { methodology: 'scrum', prioritizationMethod: 'none', enabledTools: null }), ['criterio']);
});

test('a priority given with another method does not count, but is kept and named', () => {
  const req = { priority: null, priorityData: { method: 'rice', score: 40 } } as Parameters<typeof currentPriorityData>[0];
  assert.equal(currentPriorityData(req, 'moscow'), null);
  assert.ok(currentPriorityData(req, 'rice'));
  assert.match(stalePriorityLabel(req, 'moscow') ?? '', /RICE/);
  assert.equal(stalePriorityLabel(req, 'rice'), null);
  const legacy = { priority: 'must', priorityData: null } as Parameters<typeof currentPriorityData>[0];
  assert.ok(currentPriorityData(legacy, 'moscow'), 'the legacy MoSCoW column still counts for MoSCoW');
  assert.equal(currentPriorityData(legacy, 'rice'), null);
});

test('the backlog is ordered by the current method, unprioritized last', () => {
  const reqs = [
    { codeNumber: 1, priority: null, priorityData: null },
    { codeNumber: 2, priority: 'could', priorityData: null },
    { codeNumber: 3, priority: 'must', priorityData: null },
    { codeNumber: 4, priority: null, priorityData: { method: 'rice', score: 99 } },
  ] as unknown as Parameters<typeof sortByPriority>[0];
  assert.deepEqual(sortByPriority(reqs, 'moscow').map((r) => r.codeNumber), [3, 2, 1, 4]);
});

test('affected people from old projects become stakeholders without duplicates', () => {
  const merged = mergeLegacyStakeholders([{ id: 'a', name: 'Docentes', role: 'Sponsor', decisionLevel: 'approver' }], ['docentes', 'Estudiantes']);
  assert.deepEqual(merged.map((s) => s.name), ['Docentes', 'Estudiantes']);
  assert.equal(merged[1]?.role, '');
});

test('the process strip marks steps from real project data and names the next one', () => {
  const signals = buildProcessSignals({
    context: { methodology: 'scrum', prioritizationMethod: 'moscow', enabledTools: null },
    requirements: [{ ...bare, acceptanceCriterion: 'Dado…', priority: 'must', lifecycleState: 'draft' }],
    governance: { generalObjective: 'Meta' },
    constraints: 0, sources: 0, resolvedQuestions: 0, attachments: 0,
  });
  const process = methodologyProcess('scrum', signals);
  assert.equal(process.steps[0]?.done, true, 'Product Goal is set');
  assert.ok(process.next, 'Definition of Done is still pending');
});

test('export standards produce different document structures', () => {
  const report = {
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', name: 'P', problem: 'X', sources: [], questions: [],
    methodology: 'scrum', prioritizationMethod: 'moscow',
    requirements: [
      { id: 1, codeNumber: 1, statement: 'Bajo', kind: 'functional', sourceId: null, sourceTitle: null, sourceUrl: null, acceptanceCriterion: 'c', criterionReviewState: 'not_requested', criterionReviewRevision: 0, priority: 'could', priorityRationale: 'r', questionLinks: [] },
      { id: 2, codeNumber: 2, statement: 'Alto', kind: 'functional', sourceId: null, sourceTitle: null, sourceUrl: null, acceptanceCriterion: 'c', criterionReviewState: 'not_requested', criterionReviewRevision: 0, priority: 'must', priorityRationale: 'r', questionLinks: [] },
    ],
  } as unknown as Parameters<typeof buildMarkdownReport>[0];
  const titles = (standard: string) => reportSections(report, standard as never).map((s) => s.title).join(' | ');
  assert.notEqual(titles('ieee830'), titles('iso29148'));
  assert.notEqual(titles('agile'), titles('volere'));
  const agile = buildMarkdownReport(report, 'agile');
  assert.ok(agile.indexOf('Alto') < agile.indexOf('Bajo'), 'the agile backlog lists Must before Could');
  assert.doesNotMatch(agile, /Fit Criterion/);
  assert.equal(outOfScopeRequirements({ ...report, prioritizationMethod: 'rice' } as never).length, 0, "Won't only applies to MoSCoW");
});
