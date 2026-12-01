# Export the requirements specification as a PDF

## Objective

Complete FR-07 with a readable Spanish document based on saved project data. The report must preserve the differences between an incomplete draft, an open question, a priority not chosen, and a criterion pending review. Do not claim IEEE compliance or approval.

## Work unit

- [ ] **PDF-01 — Publish a project-scoped print report.** Delegated direct: add a printable export view reachable from the requirements workspace. A standard browser's **Print / Save as PDF** renders it without a new service or runtime package. The document contains the project, context, saved requirements with stable IDs, criteria and review states, MoSCoW and reasons, and trace links to source references and open question entries. Keep source titles/URLs and question prompts readable and linkable. Retain visible missing fields and open/pending states. Hide app navigation and controls in print; do not generate, fetch, or embed third-party data. Reuse stored project reads and a consistent snapshot; invalid/missing projects must not expose any report or other project data. No migration, commit, or upload.

## Verification and delivery

- Strict TDD per project instructions: extend `node --test src/features/discovery/*.test.ts` with report model/label cases; observe RED before implementation. Then run unit tests, typecheck, production build, and Chromium E2E using an isolated database.
- Print an actual A4 PDF from the app route with a complete draft, incomplete draft, linked source, at least one open question, decision with reason, and pending review. Use Poppler to check expected text and render/inspect sample pages. Exercise multipage pagination, mobile on-screen layout, project isolation, and print rules (no controls or app navigation).
- Forecast: about 500 authored lines if needed for render and checks. Generated images/PDFs stay outside the source repo. Earlier work is above the review budget; `ask-on-risk` slicing remains unresolved. No commit, push, or publication.

## PDF-01 evidence

- RED: a focused report-model test failed before implementation. GREEN: 21 unit cases, typecheck, production build, and Chromium E2E passed.
- Chromium generated actual A4 PDFs from saved project data. Poppler checks found the expected IDs, trace evidence, priorities, open/incomplete/pending states and no unrelated records or print controls. The long fixture flows across multiple pages through its final marker. No migration or new package.
- Applied locally; the work unit stays unchecked pending the same commit-slicing decision. Next: review the V1 workflow and prepare delivery.
