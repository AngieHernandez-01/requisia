import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();

function walkFiles(dir: string, extensions: readonly string[]): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      results.push(...walkFiles(full, extensions));
    } else if (extensions.some((ext) => entry.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

const PURE_DOMAIN_FILES = [
  'src/features/discovery/domain.ts',
  'src/features/discovery/templates.ts',
  'src/features/discovery/export.ts',
  'src/features/discovery/methodology.ts',
  'src/features/discovery/governance.ts',
  'src/features/discovery/project-search.ts',
  'src/features/discovery/project-transfer.ts',
  'src/features/discovery/requirement-filters.ts',
  'src/features/discovery/requirement-quality.ts',
];

const FORBIDDEN_DOMAIN_IMPORT = /from\s+['"](?:next(?:\/[^'"]*)?|react(?:\/[^'"]*)?|drizzle-orm(?:\/[^'"]*)?|pg|\.\/(?:database|repository)\.ts)['"]/;

test('pure discovery domain modules stay independent of Next.js, React, and database drivers', () => {
  const violations: string[] = [];
  for (const relPath of PURE_DOMAIN_FILES) {
    const content = readFileSync(join(ROOT, relPath), 'utf8');
    if (FORBIDDEN_DOMAIN_IMPORT.test(content)) {
      violations.push(relPath);
    }
  }
  assert.deepEqual(
    violations,
    [],
    `Pure domain modules must not import framework or DB drivers: ${violations.join(', ')}`,
  );
});

const FORBIDDEN_UI_IMPORT = /from\s+['"](?:drizzle-orm(?:\/[^'"]*)?|pg|[^'"]*\/(?:database|repository)\.ts)['"]/;

test('UI components do not import database or repository modules directly', () => {
  const componentFiles = walkFiles(join(ROOT, 'src/components'), ['.ts', '.tsx']);
  const violations: string[] = [];
  for (const file of componentFiles) {
    const content = readFileSync(file, 'utf8');
    if (FORBIDDEN_UI_IMPORT.test(content)) {
      violations.push(relative(ROOT, file));
    }
  }
  assert.deepEqual(
    violations,
    [],
    `UI components must talk to API routes instead of DB/repository: ${violations.join(', ')}`,
  );
});

const SECRET_PATTERNS: readonly { name: string; regex: RegExp }[] = [
  { name: 'PEM private key', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'Google OAuth client secret', regex: /GOCSPX-[A-Za-z0-9_-]{20,}/ },
  { name: 'Resend API key', regex: /\bre_[A-Za-z0-9]{20,}\b/ },
  {
    name: 'Remote PostgreSQL credentials URL',
    regex: /postgres(?:ql)?:\/\/[^/\s'"]+:[^@\s'"]+@(?!127\.0\.0\.1\b|localhost\b|db\b)[a-zA-Z0-9.-]+/,
  },
];

test('source files and scripts contain no hardcoded production secrets', () => {
  const files = [
    ...walkFiles(join(ROOT, 'src'), ['.ts', '.tsx', '.js', '.mjs']),
    ...walkFiles(join(ROOT, 'scripts'), ['.ts', '.js', '.mjs']),
  ].filter((file) => !file.endsWith('architecture.test.ts'));

  const findings: string[] = [];
  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    for (const { name, regex } of SECRET_PATTERNS) {
      if (regex.test(content)) {
        findings.push(`${relative(ROOT, file)} (${name})`);
      }
    }
  }
  assert.deepEqual(findings, [], `Hardcoded secrets detected: ${findings.join(', ')}`);
});
