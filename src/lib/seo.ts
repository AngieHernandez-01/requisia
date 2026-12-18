export const SITE_NAME = 'Requisia';

export const SITE_TITLE = 'Requisia · Gestión de requisitos y especificación SRS';

export const SITE_DESCRIPTION =
  'Plataforma web de ingeniería de requisitos basada en ISO/IEC/IEEE 29148, IEEE 830, ISO/IEC 25010:2023 e IREB. Organiza levantamiento, evidencia, trazabilidad (RTM), priorización (MoSCoW, RICE, RAG) y exportación SRS en PDF, Markdown y CSV.';

export const SITE_KEYWORDS = [
  'ingeniería de requisitos',
  'gestión de requisitos',
  'especificación de requisitos',
  'SRS',
  'ISO/IEC/IEEE 29148',
  'IEEE 830',
  'ISO/IEC 25010',
  'IREB',
  'matriz de trazabilidad',
  'RTM',
  'priorización MoSCoW',
  'RICE',
  'levantamiento de requisitos',
  'análisis de proyectos',
  'Requisia',
];

export const PRIVATE_PAGE_ROBOTS = {
  index: false,
  follow: false,
  nocache: true,
} as const;

export function getSiteUrl(): string {
  const raw = process.env.APP_URL?.trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      return parsed.origin;
    } catch {
      // Fallback to default local URL if APP_URL is malformed
    }
  }
  return 'http://127.0.0.1:3000';
}

export function buildSoftwareApplicationJsonLd(): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'Requirements Management',
    operatingSystem: 'Web',
    inLanguage: 'es',
    url: siteUrl,
    description: SITE_DESCRIPTION,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    featureList: [
      'Levantamiento de contexto, objetivos, alcance, supuestos y restricciones',
      'Requisitos funcionales y no funcionales según ISO/IEC 25010:2023',
      'Priorización adaptable: MoSCoW, RICE, Semáforo RAG, Juicio de Expertos y escalas personalizadas',
      'Matriz de trazabilidad (RTM), dependencias entre requisitos, riesgos y stakeholders',
      'Bloques enriquecidos: mediciones, checklists, tablas personalizadas y planos/archivos adjuntos',
      'Exportación de especificación SRS (ISO/IEC/IEEE 29148, IEEE 830 y Backlog Ágil) en PDF, Markdown y CSV',
    ],
  };
}
