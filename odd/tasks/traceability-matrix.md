# Review requirements in a traceability matrix

## Objective

Give the student one place to review saved requirement evidence and decide what to address before delivery. Build the first recommended improvement only: a read-only, filterable project matrix. Version snapshots and project archiving remain out of scope.

## Work unit

- [ ] **MATRIX-01 — Show evidence, priority and pending items per requirement.** Delegated direct: link from the project's requirements workspace, read the existing project-scoped snapshot, and show one row per requirement with stable ID, statement, source, criterion and review state, linked questions and MoSCoW priority. Link to existing requirement/source/question anchors. Let students combine a priority and a pending condition (no criterion, no source, review pending, or at least one open linked question). Include unprioritized work, clear and empty states, a comparison table for desktop, and a readable small-screen layout. Do not assign priorities, declare approval, duplicate database data, add migrations, or touch the existing PDF workflow.

## Verification and delivery

- Strict TDD from project instructions: first observe RED with `node --test src/features/discovery/traceability-matrix.test.ts`, then unit suite, typecheck, build and Chromium E2E on a disposable PostgreSQL instance.
- Verify intersection of **Must** and **Sin criterio de aceptación**, independence of other gap filters, preserved stable links and project isolation. Verify a visible empty state, clearing filters, invalid/missing-project behavior, and no horizontal overflow at 320 px.
- Forecast about 450 authored lines; generated artifacts excluded. Previous work already exceeds the accumulated review budget; slicing remains unresolved. No commit, push, publication, external services, or new dependencies.
