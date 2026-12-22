# Arquitectura de Requisia

Requisia es una aplicación web Next.js App Router (`output: 'standalone'`) respaldada por PostgreSQL 18 y Drizzle ORM para estructurar el ciclo completo de descubrimiento y especificación de requisitos en proyectos multidisciplinarios (software, arquitectura, ingeniería, diseño 3D, videojuegos/media, marketing, eventos, educación, salud, negocios, académico y personal).

## Flujo de datos y capas

```text
Next.js App Router pages & client components (src/app/, src/components/)
                              ↓
           Next.js Route Handlers & Auth (src/app/api/, src/features/auth/)
                              ↓
   Validación estricta y dominio puro (src/features/discovery/domain.ts, web.ts,
        templates.ts, methodology.ts, governance.ts, export.ts, project-transfer.ts)
                              ↓
      Repositorio transaccional y storage (repository.ts, database.ts, r2-storage.ts)
                              ↓
     Drizzle ORM + PostgreSQL 18 (schema.ts, drizzle/) + Cloudflare R2 (opcional)
```

### Fronteras verificadas automáticamente

Las reglas de separación de capas están protegidas por pruebas guardia en `src/features/discovery/architecture.test.ts`:

- **Dominio puro (`src/features/discovery/`):** `domain.ts`, `templates.ts`, `export.ts`, `methodology.ts`, `governance.ts`, `project-search.ts`, `project-transfer.ts`, `requirement-filters.ts` y `requirement-quality.ts` permanecen independientes de Next.js, React, `drizzle-orm` y `pg`.
- **UI (`src/components/`):** interactúa con los datos únicamente mediante rutas HTTP (`src/app/api/`) y nunca importa `database.ts`, `repository.ts`, `drizzle-orm` ni `pg`.
- **Autenticación y aislamiento (`src/features/auth/`):** contraseñas con `scrypt`, sesiones `HttpOnly` en PostgreSQL, Google OAuth 2.0, recuperación de contraseña vía Resend y aislamiento de proyectos por `user_id` (`REQUIRE_AUTH=true` en producción; `REQUIRE_AUTH=false` opcional en desarrollo local).
- **Persistencia (`schema.ts`, `repository.ts`, `drizzle/`):** migraciones aditivas, llaves foráneas compuestas para integridad por proyecto, restricciones `CHECK`, transacciones atómicas (`FOR UPDATE`, `REPEATABLE READ`) e índice compuesto `(user_id, created_at, id)`.
- **Adjuntos (`r2-storage.ts`):** cliente AWS SigV4 sin dependencias para Cloudflare R2 con respaldo automático en PostgreSQL cuando las variables `R2_*` no están configuradas.

## Entorno local, hooks y CI

- **Local:** Docker Compose levanta solo PostgreSQL 18 en `127.0.0.1` (`compose.yaml`); las credenciales viven en `.env` (ignorado por Git).
- **Git hooks versionados (`.githooks/`):** activados automáticamente con `npm ci` (`prepare`) o `npm run hooks:install`. `pre-commit` bloquea commits directos a `main`, bloquea `.env`/claves privadas y corre Biome sobre archivos staged; `pre-push` corre `typecheck` y `npm test`.
- **CI (`.github/workflows/ci.yml`):** se ejecuta en Pull Requests hacia `main` y pushes a `main` (ignorando cambios exclusivos de `.md` / `docs/**`), con `cancel-in-progress: true`, validando `lint`, `test`, `typecheck`, `build` y `docker build`.
