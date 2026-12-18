# Implemented architecture

Requisia is a local, unauthenticated Next.js App Router workspace backed by PostgreSQL 18 and Drizzle ORM. It implements the discovery-to-specification workflow: project context, one-click example seeding, sources, notes, open/resolved/reopenable questions, FR/NFR traceable requirement drafts with BDD criterion template, MoSCoW prioritization with rationale, explicit criterion review after declared meaning changes, filterable Cards and RTM table views, safe CRUD with referential protection, and printable A4 PDF, Markdown (`.md`), and CSV (`.csv`) exports.

Authentication, multi-user isolation, public hosting, AI generation, and external integrations remain out of scope for V1.

## Request and data flow

```text
Next.js App Router pages & client forms (src/app/, src/components/)
                          ↓
            Next.js Route Handlers (src/app/api/)
                          ↓
     Input validation & domain rules (web.ts, domain.ts, export.ts)
                          ↓
        Transactional repository (repository.ts, database.ts)
                          ↓
          Drizzle ORM + PostgreSQL 18 (schema.ts, drizzle/)
```

### Layers

- **Domain & validation (`src/features/discovery/`):**
  - `domain.ts`: framework- and database-independent project and question constructors.
  - `web.ts`: strict input parsers and route ID validators (UUIDs, positive 32-bit requirement IDs, safe HTTP(S) URLs without embedded credentials, MoSCoW categories, criterion review transitions).
  - `export.ts`: pure presentation helpers shared by the requirements workspace and the printable report (`displayRequirementId`, `requirementCompletenessLabel`, `priorityLabel`, `reviewStateLabel`).
  - `project-search.ts`: case- and diacritic-insensitive project name filtering.
- **Persistence (`database.ts`, `schema.ts`, `repository.ts`, `drizzle/`):**
  - `database.ts` caches the `pg` connection pool on `globalThis` in development to prevent connection leaks across Hot Reload.
  - `schema.ts` enforces project isolation at the database level via composite foreign keys (`(project_id, source_id)`, `(project_id, question_id)`, `(project_id, requirement_id)`) and `CHECK` constraints for question resolution states, MoSCoW priority/rationale pairs, and criterion review invariants.
  - `repository.ts` uses transactions (`FOR UPDATE` row locks on requirement edits and question-link replacements, and `REPEATABLE READ` + `READ ONLY` for consistent PDF report snapshots).
- **UI & styling (`src/components/`, `src/app/styles/`):**
  - Reusable client primitives in `src/components/ui/`: `useFormMutation` (standardized `fetch`, pending state, accessible focus-on-error, and `router.refresh()`), `FormError`, `FormSuccess`, `SubmitButton`, `DisclosureSection`, and `EmptyState`.
  - Domain-scoped form modules under `src/components/projects/`, `src/components/questions/`, `src/components/evidence/`, and `src/components/requirements/`.
  - Modular CSS under `src/app/styles/` (`tokens.css`, `workspace.css`, `export.css`, `print.css`) imported in deterministic cascade order by `src/app/styles.css`.

## Local environment and CI

- Docker Compose runs **only PostgreSQL 18**, bound to `127.0.0.1`, with a named volume at `/var/lib/postgresql`. Credentials live in an ignored `.env` file copied from `.env.example`.
- No external fonts, image assets, telemetry, or remote services are used by the application.
- `.github/workflows/ci.yml` runs `npm test` (unit + API route tests), `npm run typecheck`, and `npm run build` on pushes and pull requests targeting `test` and `main`.
