# Resolve an open project question

## Objective

Close an identified discovery gap: when a student learns the answer, they can record it and resolve the question without deleting the original prompt or its saved evidence links. This is a local follow-up to the verified V1; authentication, reopening, answer revision history, and public deployment are out of scope.

## Work unit

- [ ] **QRES-01 — Preserve answers and trace links when resolving a question.** Delegated direct: require a nonblank answer, change the selected same-project question from open to resolved, and store the resolution time. Preserve its ID, prompt and note/requirement associations. Keep resolved questions visibly separate, available in evidence selectors, and reachable through existing anchors. The home counter excludes resolved questions. The report labels open and resolved questions separately and includes answers and still-valid trace links. Reject invalid/missing or cross-project IDs and prevent overwriting an existing resolution as an accidental repeat.

## Verification and delivery

- Strict TDD per project instructions: first observe RED with `node --test src/features/discovery/web.test.ts` for parsing resolution input. Run unit tests, typecheck, build and Chromium E2E with temporary PostgreSQL.
- Verify resolving changes the home count, records the answer, and retains the original note and requirement links in the UI and print report after reopening. A blank answer or foreign project cannot resolve a question.
- Verify fresh migration and upgrade from the open-only schema; every existing question remains open until explicitly resolved. Direct SQL must reject invalid state/answer/time combinations. Use fictional data only. Render and read a PDF with both states.
- Forecast: about 540 authored lines, generated artifacts excluded. The earlier `ask-on-risk` slicing choice is still unresolved. Keep the verified work local, no commit, push or deploy.

## QRES-01 evidence

- Observed RED before the parser existed. GREEN: 23 unit tests, typecheck, build, and Chromium E2E passed.
- Upgraded an existing open-only database without changing question state or links. PostgreSQL rejected invalid direct writes. The browser verified answer persistence, lower pending count and preserved note/requirement links. The printed PDF retained the resolved question destination and answer alongside remaining open items.
- Applied locally; checkbox remains open until a work-unit commit can be organized under the pending slicing decision.
