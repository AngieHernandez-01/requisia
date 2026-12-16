# Estado del proyecto

**Estado: V2 multidisciplinaria completa y verificada en `test`.** Requisia cubre todo el ciclo de análisis y especificación de requisitos para proyectos de software, arquitectura, ingeniería, salud, negocios o investigación académica, con persistencia en PostgreSQL 18 y exportación lista para presentar.

## Resumen de capacidades verificadas

| Área | Estado actual |
|---|---|
| Creación adaptativa | Asistente de creación con vista previa en vivo para **7 ámbitos**, **6 metodologías**, **5 estándares de exportación**, **11 métodos de priorización + personalizado**, herramientas activables y preguntas guía iniciales opcionales. |
| Levantamiento y gobernanza | Contexto editable (problema, personas afectadas, supuestos, restricciones), preguntas abiertas/resueltas (con reapertura), fuentes HTTP(S), notas, **Glosario IREB**, **Objetivos y alcance**, **Matriz de riesgos** (Probabilidad × Impacto), **Stakeholders** y **Control de versiones con firmas**. |
| Requisitos y trazabilidad | Identificadores estables `REQ-NNN`, clasificación FR/NFR con las **9 características de ISO/IEC 25010:2023**, métodos de verificación ISO 29148, plantillas **EARS**, **Historia de Usuario** y **BDD/Gherkin**, ciclo de vida (`Borrador → Verificado`), vínculo a objetivos y **dependencias/conflictos entre requisitos**. |
| Bloques técnicos por requisito | Editor lateral (`SlideDrawer`) para **planos e imágenes adjuntas** (almacenados en PostgreSQL e incrustados en PDF), **medidas**, **checklists interactivos** y **tablas personalizadas**. |
| Búsqueda y filtros | Barra de búsqueda con bandeja desplegable y chips removibles en el Home (ámbito, metodología, priorización, avance) y en Requisitos (estado, prioridad adaptativa, tipo, ciclo de vida, objetivo), con vista de Tarjetas y Matriz RTM. |
| Exportación entregable | Vista **PDF A4 imprimible** (`REPEATABLE READ`), **Markdown (`.md`)** y **Matriz CSV (`.csv`)** con selección de estándar (**ISO/IEC/IEEE 29148:2018**, **IEEE 830**, **Ágil/Scrum**, **Volere**, **Ficha técnica**). |
| Persistencia | Migraciones aditivas (`drizzle/0000`–`0015`), transacciones atómicas y restricciones `CHECK` + llaves foráneas compuestas en PostgreSQL 18. |
| Validación | `npm run lint`, **52 pruebas unitarias y de rutas API** (`npm test`), `npm run typecheck`, `npm run build` y suite **E2E en Playwright (`scripts/e2e.mjs`)** contra PostgreSQL 18 aislado en verde. |

## Próximos pasos (producción)

Para un despliegue público multiusuario quedaría pendiente definir **autenticación / cuentas de usuario**, políticas de privacidad y entorno de hosting gestionado.
