# Review acceptance criteria after a meaning change

## Objective

Implement FR-06 without automatic semantic judgment. A student declares that a requirement edit changes its meaning, sees the criterion marked pending, and explicitly confirms review of the current version. Correcting the requirement wording alone leaves the review state unchanged. Editing an already reviewed criterion itself does not carry its earlier confirmation to the new text. No PDF, history, external data, or deployment.

## Work unit

- [ ] **REVIEW-01 — Track and explicitly confirm criterion review.** Delegated direct: add additive review state/version to the existing criterion, opt-in Spanish declaration in the requirement edit form, visible pending/reviewed states, and a project-scoped explicit confirmation. A new or existing criterion is not assumed reviewed. While pending, editing a criterion does not confirm it. Review confirmation from an outdated view must not clear newer pending work. Preserve the requirement ID, source, question links, priority, and prior response contracts. A draft with no criterion cannot be shown as reviewed.

## Verification and delivery

- Strict TDD from project instructions: add focused parser and transition scenarios first and observe RED with `node --test src/features/discovery/web.test.ts`; then run full unit suite, typecheck, build, and Chromium E2E.
- Test a declared meaning change, persistence of pending status after ordinary edits and fresh reload, explicit confirmation, revision conflict in a stale view, and rejection across projects. Verify pending without confirmed review is not silently cleared by criterion revisions.
- PostgreSQL: verify a fresh install and upgrade from TRACE-01 preserving prior drafts and evidence without assuming review, and reject impossible criterion/state combinations.
- Forecast: about 440 authored lines; generated artifacts excluded. Earlier work is still above the accumulated review budget; `ask-on-risk` slicing is unresolved. No commit, push, or publication. Roll back only the additive feature and migration if needed.

## REVIEW-01 evidence

- RED: focused tests failed before the review parser and transition were implemented. GREEN: 17 unit cases, typecheck, production build, and Chromium E2E passed.
- Verified declared changes, pending-state retention under wording edits, current-revision confirmation, outdated and cross-project confirmation rejected, and persistence on reopen. PostgreSQL rejected invalid review states and revisions; upgrade preserved links and other evidence without assuming prior review.
- Applied locally; the work unit stays unchecked pending the same commit-slicing decision. Next product slice: FR-07 PDF export.
- Browser readback also confirmed the review confirmation uses the existing button design with a touch target of at least 44 px.
