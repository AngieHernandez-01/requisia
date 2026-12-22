import Link from 'next/link';
import { BrandLogo } from '../ui/brand-logo.tsx';

const STANDARDS = [
  'ISO/IEC/IEEE 29148:2018',
  'ISO/IEC 25010:2023',
  'IEEE 830',
  'IREB CPRE',
  'Scrum',
  'Volere',
] as const;

const DOMAINS = [
  'Software',
  'Arquitectura',
  'Ingeniería',
  'Salud',
  'Negocios',
  'Investigación académica',
] as const;

const STEPS = [
  {
    number: '01',
    title: 'Configura a tu medida',
    description:
      'Elige ámbito, metodología, estándar de entrega y priorización, o activa el modo simple para empezar sin fricción.',
  },
  {
    number: '02',
    title: 'Levanta y traza requisitos',
    description:
      'Centraliza preguntas, fuentes, glosario y requisitos REQ-NNN con plantillas EARS/BDD, dependencias y matriz RTM.',
  },
  {
    number: '03',
    title: 'Exporta listo para presentar',
    description:
      'Genera un documento PDF A4 imprimible con planos, riesgos, glosario y firmas, o descarga en Markdown y CSV.',
  },
] as const;

const HIGHLIGHTS = [
  {
    title: 'Priorización multidisciplinaria',
    description:
      'Soporte nativo para MoSCoW, Semáforo RAG, RICE, Kano, WSJF, Eisenhower, Matriz Ponderada o una escala propia.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="4" y1="21" x2="4" y2="14" />
        <line x1="4" y1="10" x2="4" y2="3" />
        <line x1="12" y1="21" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12" y2="3" />
        <line x1="20" y1="21" x2="20" y2="16" />
        <line x1="20" y1="12" x2="20" y2="3" />
        <line x1="2" y1="14" x2="6" y2="14" />
        <line x1="10" y1="8" x2="14" y2="8" />
        <line x1="18" y1="16" x2="22" y2="16" />
      </svg>
    ),
  },
  {
    title: 'Bloques técnicos por requisito',
    description:
      'Adjunta planos e imágenes incrustados en el PDF, tablas personalizadas, mediciones y checklists interactivos.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    title: 'Calidad y trazabilidad (RTM)',
    description:
      'Avisos automáticos de sintaxis, clasificación funcional y no funcional ISO/IEC 25010:2023 y vínculo directo a objetivos.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="9 11 12 14 22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
  },
  {
    title: 'Gobernanza en un solo espacio',
    description:
      'Glosario IREB, matriz de riesgos Probabilidad × Impacto, mapa de stakeholders y control de versiones con firmas.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
] as const;

export function LandingPage() {
  return (
    <main className="shell landing-shell">
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-hero-copy">
          <p className="eyebrow">ESPACIO DE REQUISITOS</p>
          <h1 id="landing-title" className="landing-title">
            De las preguntas iniciales a una especificación lista para entregar.
          </h1>
          <p className="landing-subtitle">
            Requisia estructura el levantamiento, la trazabilidad y la documentación de requisitos para proyectos de
            software, arquitectura, ingeniería, salud, negocios o investigación académica.
          </p>
          <div className="landing-actions">
            <Link href="/register" className="landing-btn-primary">
              <span>Crear cuenta gratis</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Link>
            <Link href="/login" className="landing-btn-secondary">
              Iniciar sesión
            </Link>
          </div>
          <p className="landing-meta">
            Acceso con correo o Google · Proyectos privados por cuenta · Exportación PDF, Markdown y CSV
          </p>
        </div>

        <aside className="landing-preview" aria-label="Vista previa de un proyecto en Requisia">
          <header className="landing-preview-header">
            <div className="landing-preview-title-group">
              <span className="landing-preview-eyebrow">PROYECTO DE EJEMPLO</span>
              <strong className="landing-preview-name">Plataforma Clínica v2</strong>
            </div>
            <span className="landing-preview-badge is-accent">ISO/IEC/IEEE 29148</span>
          </header>

          <div className="landing-preview-tabs" aria-hidden="true">
            <span>Contexto</span>
            <span className="is-active">Requisitos</span>
            <span>Matriz RTM</span>
            <span>Exportar</span>
          </div>

          <div className="landing-preview-list">
            <article className="landing-preview-card">
              <div className="landing-preview-card-top">
                <code className="landing-preview-code">REQ-001</code>
                <div className="landing-preview-pills">
                  <span className="landing-preview-pill is-accent">Must</span>
                  <span className="landing-preview-pill is-success">Verificado</span>
                </div>
              </div>
              <p className="landing-preview-statement">
                Cuando un paciente solicite su historia clínica, el sistema debe validar el consentimiento firmado en
                menos de 2 segundos.
              </p>
              <div className="landing-preview-tags">
                <span>EARS</span>
                <span>ISO 25010 · Seguridad</span>
                <span>OBJ-01</span>
              </div>
            </article>

            <article className="landing-preview-card">
              <div className="landing-preview-card-top">
                <code className="landing-preview-code">REQ-002</code>
                <div className="landing-preview-pills">
                  <span className="landing-preview-pill is-info">Should</span>
                  <span className="landing-preview-pill">Aprobado</span>
                </div>
              </div>
              <p className="landing-preview-statement">
                Incluir plano de distribución de sala y checklist de verificación técnica en el anexo entregable.
              </p>
              <div className="landing-preview-tags">
                <span>Plano adjunto</span>
                <span>Checklist 4/4</span>
                <span>OBJ-02</span>
              </div>
            </article>
          </div>

          <footer className="landing-preview-footer">
            <span className="landing-preview-footer-label">Entregable listo</span>
            <div className="landing-preview-formats">
              <span>PDF A4</span>
              <span>Markdown</span>
              <span>CSV</span>
            </div>
          </footer>
        </aside>
      </section>

      <section className="landing-strip" aria-label="Estándares y ámbitos compatibles">
        <div className="landing-strip-row">
          <span className="landing-strip-label">Estándares</span>
          <ul className="landing-strip-list">
            {STANDARDS.map((item) => (
              <li key={item} className="landing-strip-chip">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="landing-strip-row">
          <span className="landing-strip-label">Ámbitos</span>
          <ul className="landing-strip-list is-domains">
            {DOMAINS.map((domain) => (
              <li key={domain}>{domain}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="how-it-works-title">
        <header className="landing-section-header">
          <p className="eyebrow">CÓMO FUNCIONA</p>
          <h2 id="how-it-works-title" className="landing-section-title">
            Tres pasos, sin documentos dispersos.
          </h2>
        </header>

        <ol className="landing-steps">
          {STEPS.map((step) => (
            <li key={step.number} className="landing-step-card">
              <span className="landing-step-number" aria-hidden="true">
                {step.number}
              </span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-section" aria-labelledby="highlights-title">
        <header className="landing-section-header">
          <p className="eyebrow">CAPACIDADES CLAVE</p>
          <h2 id="highlights-title" className="landing-section-title">
            Rigor técnico sin complejidad innecesaria.
          </h2>
        </header>

        <div className="landing-highlights">
          {HIGHLIGHTS.map((item) => (
            <article key={item.title} className="landing-highlight-card">
              <span className="landing-highlight-icon">{item.icon}</span>
              <div className="landing-highlight-body">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-cta" aria-labelledby="landing-cta-title">
        <div className="landing-cta-copy">
          <h2 id="landing-cta-title">Empieza tu próxima especificación con orden y trazabilidad.</h2>
          <p>Crea tu cuenta gratuita en segundos o inicia sesión para continuar con tus proyectos.</p>
        </div>
        <div className="landing-actions">
          <Link href="/register" className="landing-btn-primary">
            Crear cuenta gratis
          </Link>
          <Link href="/login" className="landing-btn-secondary">
            Iniciar sesión
          </Link>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-brand">
          <BrandLogo size={22} />
          <span>Requisia</span>
          <span className="landing-footer-sep" aria-hidden="true">·</span>
          <span className="landing-footer-note">Gestión y especificación de requisitos</span>
        </div>
        <nav className="landing-footer-links" aria-label="Accesos de cuenta">
          <Link href="/login">Iniciar sesión</Link>
          <Link href="/register">Registrarse</Link>
        </nav>
      </footer>
    </main>
  );
}
