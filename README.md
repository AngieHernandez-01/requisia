# Requisia

**Requisia** es una aplicación web para estructurar el análisis y la especificación de requisitos de cualquier tipo de proyecto —software, diseño 3D, videojuegos, arquitectura, ingeniería, marketing, eventos, educación, salud, negocios, investigación académica o personal— desde las preguntas iniciales hasta un entregable listo para presentar.

Combina el rigor de estándares internacionales vigentes (**ISO/IEC/IEEE 29148:2018**, **ISO/IEC 25010:2023**, **IEEE 830**, **IREB CPRE**, **PMI / BABOK**, **Scrum** y **Volere**) con herramientas prácticas y personalizables para distintos rubros.

---

## Qué incluye

- **Plantillas adaptativas y plantilla IA (.json):** elige entre 13 ámbitos, metodologías, estándares de entrega y métodos de priorización (o desactívalos con *Ninguno*), o descarga la plantilla `.json` para llenarla con IA e importar un proyecto completo.
- **Levantamiento y análisis formal:** contexto del proyecto, etiquetas (`tags`), archivo/restauración, preguntas abiertas/resueltas (con conversión en 1 clic a requisito), fuentes verificables, notas (también convertibles a requisito), **glosario (IREB)**, **objetivos y alcance**, **matriz de riesgos** (Probabilidad × Impacto), **stakeholders** y **control de versiones con tabla de firmas**.
- **Requisitos trazables y bloques técnicos:** requisitos funcionales y no funcionales (**ISO/IEC 25010:2023**), ciclo de vida, dependencias/conflictos, redacción asistida (**EARS**, **Historia de Usuario**, **BDD/Gherkin**) y bloques por requisito para **planos/imágenes**, **medidas**, **checklists interactivos** y **tablas personalizadas**.
- **Priorización multidisciplinaria:** soporte para **MoSCoW**, **Semáforo (RAG)**, **Eisenhower**, **Impacto vs. Esfuerzo**, **Kano**, **RICE**, **WSJF**, **Juicio de Expertos / Likert**, **Matriz Ponderada**, **Escala simple** o **método personalizado**.
- **Búsqueda y filtros avanzados:** filtrado combinado en proyectos (ámbito, metodología, priorización y avance) y en requisitos (estado, prioridad, tipo, ciclo de vida y objetivo), con vista de tarjetas o **Matriz de Trazabilidad (RTM)**.
- **Exportación y respaldo:** vista **PDF A4 imprimible** (con planos e imágenes incrustados, resumen ejecutivo, RTM, riesgos, glosario y firmas), descarga en **Markdown (`.md`)**, **Matriz CSV (`.csv`)** y respaldo portable **JSON (`.json`)**.
- **Experiencia responsive:** modo claro y oscuro, diseño adaptable desde móvil (`320px+`) hasta escritorio y manifiesto **PWA**.

---

## Stack tecnológico

- **Frontend y Backend:** Next.js 16 (App Router, salida `standalone`), React 19, TypeScript
- **Base de datos y archivos:** PostgreSQL 18 + Drizzle ORM (migraciones SQL aditivas en `drizzle/`) + soporte opcional de **Cloudflare R2** para adjuntos (con respaldo automático en PostgreSQL)
- **Contenedores y CI/CD:** Docker multi-stage (`Dockerfile`), endpoint `/api/health` y GitHub Actions
- **Calidad y pruebas:** Biome, Node Test Runner (pruebas unitarias y de rutas API) y Playwright (E2E)

---

## Cuentas y despliegue

Requisia incluye **registro e inicio de sesión con correo y contraseña** (hash `scrypt` + sesiones `HttpOnly` en PostgreSQL), acceso con **Google OAuth 2.0**, página de perfil **Mi cuenta** (`/account`) y aislamiento de proyectos por usuario.

- En desarrollo local (`REQUIRE_AUTH=false`), puedes trabajar directo o crear tu cuenta desde **Iniciar sesión**.
- Para despliegue en producción (por ejemplo **Docker + Google Cloud Run + Neon**), define `DATABASE_URL`, `REQUIRE_AUTH=true`, `APP_URL`, y opcionalmente `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (ver `.env.example`).
- El `Dockerfile` multi-stage genera una imagen de producción en el puerto `8080` (configurable vía `PORT`) con `HEALTHCHECK` en `/api/health`.

---

## Cómo ejecutarlo en local

**Requisitos previos:** Docker (con plugin Compose), Node.js 22 y npm.

1. Crea tu archivo `.env` a partir del ejemplo y define una contraseña local:

   ```sh
   test -e .env || cp .env.example .env
   ```

   Reemplaza `replace-with-a-local-password` en `POSTGRES_PASSWORD` y `DATABASE_URL` con la misma contraseña local. *(No subas `.env` al repositorio.)*

2. Inicia PostgreSQL 18:

   ```sh
   docker compose up -d --wait db
   ```

3. Instala dependencias, aplica las migraciones y arranca la aplicación:

   ```sh
   npm ci
   npm run db:migrate
   npm run dev
   ```

4. Abre <http://127.0.0.1:3000> *(puerto `3000` por defecto en local; puedes usar otro puerto con `npm run dev -- --port 3001`)*.

Para detener PostgreSQL sin perder tus datos: `docker compose stop`.

---

## Validación y pruebas

```sh
npm run lint
npm test
npm run typecheck
npm run build
```

### Pruebas E2E (Playwright)

Las pruebas E2E (`scripts/e2e.mjs`) deben ejecutarse contra una **base de datos temporal separada** (nunca contra tus datos locales):

```sh
POSTGRES_DB=requisia_e2e POSTGRES_USER=requisia_e2e POSTGRES_PASSWORD=e2e-local-only POSTGRES_PORT=55432 \
  docker compose -p requisia-e2e up -d --wait db

export DATABASE_URL='postgres://requisia_e2e:e2e-local-only@127.0.0.1:55432/requisia_e2e'
npm run db:migrate
REQUIRE_AUTH=false npm run dev -- --port 3001   # la suite usa la app sin iniciar sesión
BASE_URL=http://127.0.0.1:3001 npm run test:e2e

# Al terminar, elimina la base temporal:
POSTGRES_DB=requisia_e2e POSTGRES_USER=requisia_e2e POSTGRES_PASSWORD=e2e-local-only POSTGRES_PORT=55432 \
  docker compose -p requisia-e2e down -v
```

---

## Documentación técnica

- [Especificación V1](docs/specs/v1.md)
- [Arquitectura](docs/architecture.md)

---

## Contribuciones

Las sugerencias, reportes de errores (*issues*) y *Pull Requests* son bienvenidos. Todo *Pull Request* requiere revisión y aprobación de la autora antes de integrarse en el repositorio, y las contribuciones aceptadas se publican bajo la misma licencia del proyecto.

---

## Licencia

**Requisia** se distribuye bajo la licencia **[PolyForm Noncommercial License 1.0.0](LICENSE)** (`PolyForm-Noncommercial-1.0.0`).

- **Permitido:** usar, clonar, estudiar, modificar y compartir el software de forma gratuita para fines **no comerciales** (uso personal, académico, educativo, investigación o sin ánimo de lucro).
- **No permitido:** uso comercial, reventa o explotación con fines de lucro (del software original o de versiones derivadas) sin autorización previa por escrito de la autora.
- **Atribución obligatoria:** cualquier copia o distribución debe conservar el archivo [`LICENSE`](LICENSE) y el aviso de derechos de autor en [`NOTICE`](NOTICE):

```text
Required Notice: Copyright (c) 2026 Angie Hernandez (https://github.com/AngieHernandez-01/requisia)
```
