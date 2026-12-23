import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAiProjectTemplate, parseProjectImportPayload } from './project-transfer.ts';

test('buildAiProjectTemplate produces a valid importable project payload', () => {
  const template = buildAiProjectTemplate();
  const parsed = parseProjectImportPayload(template);

  assert.equal(parsed.project.name, 'Nombre de tu proyecto');
  assert.equal(parsed.project.domain, 'design_3d');
  assert.equal(parsed.project.methodology, 'kanban');
  assert.equal(parsed.sources.length, 1);
  assert.equal(parsed.questions.length, 1);
  assert.equal(parsed.notes.length, 1);
  assert.equal(parsed.requirements.length, 1);
  assert.equal(parsed.requirements[0]?.sourceIndex, 0);
  assert.deepEqual(parsed.requirements[0]?.questionIndexes, [0]);
  assert.equal(parsed.requirements[0]?.checklist?.length, 2);
});

test('parseProjectImportPayload rejects unsafe source URLs and missing project section', () => {
  assert.throws(() => parseProjectImportPayload({}), /sección "project"/i);
  assert.throws(
    () =>
      parseProjectImportPayload({
        project: { name: 'Proyecto prueba' },
        sources: [{ title: 'Mal', url: 'javascript:alert(1)' }],
      }),
    /Fuente #1/i,
  );
});

test('parseProjectImportPayload supports minimal project without optional arrays', () => {
  const parsed = parseProjectImportPayload({
    project: {
      name: 'Escudo en Blender',
      domain: 'design_3d',
      methodology: 'none',
      exportStandard: 'none',
      prioritizationMethod: 'none',
      tags: ['Blender', '3D', 'Blender'],
    },
    requirements: [
      { statement: 'Modelar la silueta base del escudo' },
    ],
  });

  assert.equal(parsed.project.name, 'Escudo en Blender');
  assert.deepEqual(parsed.project.tags, ['Blender', '3D']);
  assert.equal(parsed.requirements.length, 1);
  assert.equal(parsed.requirements[0]?.priority, undefined);
});
