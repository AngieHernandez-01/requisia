# Project status

**State: SEARCH-01 verified locally; not published.** The project workspace now supports case- and accent-insensitive name search and shows recently created projects first. The original V1 previously passed an empty-database-to-PDF check and a database container restart.

## Evidence

| Area | Current state |
|---|---|
| Product specification | Drafted in [v1 specification](specs/v1.md); the app captures project context (FR-01) and preserves notes, source references, and open questions (FR-02), supports traceable requirement drafts (FR-03), records first-delivery MoSCoW priorities and rationales (FR-04), preserves requirement trace links (FR-05), requests explicit criterion review after declared meaning changes (FR-06), and exports a faithful PDF (FR-07). |
| Application | Next.js pages and server-side API routes for project create/list/read/context update, question create, and project-scoped source and note capture, requirement create/edit, priority updates, project question-link updates, versioned criterion review, and a dedicated print report. |
| Responsive redesign | The dark Spanish home starts with saved projects and their live open-question counts. **Nuevo proyecto** is visible in the initial 320×690 viewport and opens a separate form. Chromium verified reflow at 320, 390, and 1440 px. |
| Project search | The home filters by name as the student types, handles queries without accents, and restores all rows when cleared. Project URLs, counts, and API order remain unchanged. |
| Project context | Edit the problem and affected groups after creation. Both are optional, and explicit clearing does not remove other project data. The report links back to the context editor on screen. |
| Source references | Valid HTTP(S) links reopen with the correct project; unsupported links and invalid project IDs are rejected. The application does not fetch external links. |
| Notes | Can be saved independently or linked to existing project evidence. Linked questions stay open. PostgreSQL rejects associations to another project. |
| Requirement drafts | A dedicated page lists stable IDs, statements, sources, and criteria. Missing evidence is shown explicitly; an edit preserves the ID. |
| First-delivery priority | One explicit MoSCoW category with a required reason. Existing drafts remain unprioritized after upgrade until a student chooses. Priority is separate from completion or approval. |
| Trace links | Students can select multiple questions, including resolved ones, and follow them from their evidence. Removing a link does not change the question. |
| Question resolution | A nonblank answer resolves an open question. The pending count drops; the same ID remains available through notes, requirements, and the report. |
| Criterion review | Declared meaning changes set review pending; edits to a pending criterion require review of its current revision. Explicit confirmation is separate from requirement approval. |
| PDF export | From the requirements page, choose **Exportar PDF**, then **Imprimir o guardar PDF** and use the browser’s **Guardar como PDF** destination. The A4 report preserves requirement IDs, links, priorities, criteria and incomplete/open/pending labels. It does not claim formal compliance. |
| Persistence | Additive migrations preserve prior records. Verified upgrade with existing priority and trace links, fresh install, and direct rejection of invalid review states and revisions. |
| Local service | PostgreSQL 18 Compose service, loopback port binding, named volume, and placeholder environment example. |
| Unit tests | `npm test` — 26 unit cases passed. |
| Typecheck | `npm run typecheck` — passed. |
| Production build | `npm run build` — passed with Next.js TypeScript compiler API enabled (`experimental.useTypeScriptCli: false`). |
| Browser/database integration | Chromium ran the full synthetic workflow against a new PostgreSQL 18 Compose volume. After restarting the web server and recreating the database container without deleting the volume, the saved project and report data remained available. Browser-generated A4 PDF verified against the persisted report. Existing locked dependencies were reused; no fresh package install was tested. |

## Next step

Organize the verified local changes into reviewable commits before preparing the portfolio repository. Authentication, privacy rules, and hosting must be decided before any public app deployment.
