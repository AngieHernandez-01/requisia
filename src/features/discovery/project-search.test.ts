import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesProjectName, normalizeProjectSearch } from './project-search.ts';

test('normalizes names by case and diacritics', () => {
  assert.equal(normalizeProjectSearch('  Gestión de Proyectos  '), 'gestion de proyectos');
  assert.equal(normalizeProjectSearch('A\u1ab0'), 'a');
});

test('matches a trimmed, case- and diacritic-insensitive substring query', () => {
  assert.equal(matchesProjectName('Gestión Ágil', '  gestion  '), true);
  assert.equal(matchesProjectName('Gestión Ágil', 'AGIL'), true);
  assert.equal(matchesProjectName('Gestión Ágil', 'producto'), false);
});

test('an empty or whitespace-only query keeps every project', () => {
  assert.equal(matchesProjectName('Gestión Ágil', ''), true);
  assert.equal(matchesProjectName('Gestión Ágil', '   '), true);
});
