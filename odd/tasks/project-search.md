# Find a project in the workspace

## Objective

Make the existing **Tus proyectos** list easier to scan without adding folders, categories, accounts, or a cross-project content search.

## Work unit

- [ ] **SEARCH-01 — Find by name and show newly created projects first.** Delegated direct: add a clearly labelled live name filter, ignoring case and diacritics, retaining the creation date and real open-question count. A nonmatching query has a distinct empty state; clearing it restores the list. Sort the home newest-first with stable tie breaking. Keep public API list/order and project routes unchanged. No migration, dependencies, redirects, or new data collection.

## Verification and delivery

- Strict TDD from project instructions: add focused filtering cases and observe RED before source, then run the unit suite, typecheck, production build, and local Chromium E2E on transient PostgreSQL.
- Verify ordered rows, a multi-project filter without accents or matching case, no-results/clear states, 320px usability, correct open-question counts and prior flows.
- Forecast about 250 authored lines. The accumulated earlier review slices remain undecided. Keep changes local, no commit, push or publication. Rollback boundary: home query, list/filter UI, and tests/docs.

## SEARCH-01 evidence

- Strict RED before search; GREEN: 26 unit cases, typecheck, build, and full Chromium E2E.
- Verified mixed-case accentless matching, distinct no-results and clear states, newest-first home, unchanged API ordering and counts, and 320px reflow with multiple projects.
- Applied locally with no schema change or new dependency. The task remains open until the earlier commit-slicing decision.
