# Project status

**State: V1.5 workspace complete and verified locally on `test` (not pushed yet).** All V1 functional requirements (FR-01 through FR-07) plus the redesigned light/dark workspace, one-click example project, FR/NFR classification with BDD criterion template, Requirements Traceability Matrix (RTM) view with filters, safe CRUD + resolved question reopening, and Markdown/CSV exports are implemented and verified locally.

## Evidence

| Area | Current state |
|---|---|
| Product specification | Drafted in [v1 specification](specs/v1.md); captures project context (FR-01), notes/sources/open questions (FR-02), traceable requirement drafts (FR-03), MoSCoW priorities and rationales (FR-04), requirement trace links (FR-05), explicit criterion review after declared meaning changes (FR-06), and faithful A4 PDF export (FR-07). |
| Application | Next.js App Router pages and server-side API route handlers for project create/list/read/context update, question create/resolve, source and note capture, requirement create/edit, priority updates, project question-link updates, versioned criterion review, and a dedicated print report. |
| Frontend architecture | Reusable UI primitives (`src/components/ui/`) and `useFormMutation` hook shared across domain-scoped form modules (`projects/`, `questions/`, `evidence/`, `requirements/`), using `router.refresh()` and `pending` states. CSS split into `tokens.css`, `workspace.css`, `export.css`, and `print.css`. |
| Responsive redesign | Dark Spanish-first home starts with saved projects and live open-question counts. **Nuevo proyecto** is visible in the initial 320×690 viewport and opens a separate form. Chromium verified reflow at 320, 390, and 1440 px. |
| Project search | Filters by name as the student types, handles queries without accents, and restores all rows when cleared. Project URLs, counts, and API order remain unchanged. |
| Project context | Edit problem and affected groups after creation. Both are optional, and explicit clearing does not remove other project data. The report links back to the context editor on screen. |
| Source references | Valid HTTP(S) links reopen with the correct project; unsupported links, embedded credentials, and invalid project IDs are rejected. The application does not fetch external links. |
| Notes | Can be saved independently or linked to existing project evidence. Linked questions stay open. PostgreSQL composite foreign keys reject cross-project associations. |
| Requirement drafts | Lists stable `REQ-NNN` IDs, statements, sources, and criteria. Missing evidence is shown explicitly; edits preserve the ID. |
| First-delivery priority | One explicit MoSCoW category with a required reason. Existing drafts remain unprioritized until a student chooses. Priority is separate from completion or approval. |
| Trace links | Students can select multiple questions (open or resolved) and follow them from their evidence. Removing a link does not change the question. |
| Question resolution | A nonblank answer resolves an open question. The pending count drops; the same ID remains available through notes, requirements, and the report. |
| Criterion review | Declared meaning changes set review pending; edits to a pending criterion require review of its current revision. Explicit confirmation is separate from requirement approval. |
| PDF export | Dedicated A4 print report from a `REPEATABLE READ` snapshot preserving requirement IDs, links, priorities, criteria, and incomplete/open/pending labels. |
| Persistence | Additive migrations (`drizzle/0000`–`0007`), `globalThis` pool caching in dev, transactional writes, and database-level `CHECK` + composite FK invariants. |
| Unit & API tests | `npm test` — 42 unit cases passed (domain, validation, ISO 29148 quality hints, requirement filters & MoSCoW 60% balance, export MD/CSV, search, and API route handlers). |
| Typecheck | `npm run typecheck` — passed. |
| Production build | `npm run build` — passed with Next.js TypeScript compiler API enabled (`experimental.useTypeScriptCli: false`). |
| CI | `.github/workflows/ci.yml` configured to run `npm test`, `npm run typecheck`, and `npm run build` on `test` and `main`. |
| Browser/database integration | Chromium E2E suite (`scripts/e2e.mjs`) exercises the full synthetic workflow against a disposable PostgreSQL 18 Compose volume, including persistence across restarts and print/PDF rendering. |

## Next step

Continue incremental improvements on `test` (such as edit/delete flows for evidence and questions, or reopening resolved questions) and run the full E2E suite against a disposable PostgreSQL 18 database before merging `test` into `main`. Authentication, privacy rules, and hosting must be decided before any public deployment.
