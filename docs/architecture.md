# Implemented architecture

This vertical slice connects the framework-independent discovery domain to a local Next.js application and PostgreSQL persistence. The scope is intentionally limited to project context and unanswered questions; there is no authentication, public hosting, notes, requirements, AI, or PDF export.

## Request and data flow

```text
Next.js pages and API routes
              ↓
      discovery repository
              ↓
    createProject / addQuestion
              ↓
      Drizzle + PostgreSQL
```

- `src/features/discovery/domain.ts` remains framework- and database-independent.
- `web.ts` validates and normalizes input, including UUID route IDs.
- `repository.ts` applies the existing domain constructors and persists records with Drizzle.
- Next.js route handlers expose project list/create, project read, and open-question create. Database work remains on the server.
- `schema.ts` and the generated migration define UUID-backed projects and questions. Questions belong to exactly one project through a foreign key and remain explicitly `open`.

Project and question ordering is deterministic by creation timestamp then UUID. Empty context stays absent instead of being filled with guessed values. Invalid project IDs are rejected before any question write; a missing project returns not found.

## Local environment

Docker Compose uses PostgreSQL 18, binds its published port to `127.0.0.1`, and mounts a named volume at `/var/lib/postgresql`. Credentials are provided through an ignored `.env` file copied from `.env.example`. No external fonts, image assets, telemetry, or remote services are used by this slice.
