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
  'Tesis e investigación',
] as const;

const STEPS = [
  {
    number: '01',
    title: 'Cuéntale qué proyecto vas a hacer',
    description:
      'Elige tu rubro o activa el modo simple. Si quieres, Requisia te sugiere las primeras preguntas clave para arrancar sin hoja en blanco.',
  },
  {
    number: '02',
    title: 'Ordena todo lo que necesita',
    description:
      'Anota cada requisito, marca prioridades, adjunta planos o medidas y revisa qué dudas siguen abiertas antes de avanzar.',
  },
  {
    number: '03',
    title: 'Descarga un documento presentable',
    description:
      'Exporta en un clic un PDF A4 listo para tu cliente, equipo o universidad, o llévalo a Markdown y Excel (CSV).',
  },
] as const;

const HIGHLIGHTS = [
  {
    title: 'Decide qué va primero',
    description:
      'Ordena por importancia con un semáforo simple, prioridades clásicas (MoSCoW, RICE, Kano) o tu propia escala.',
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
    title: 'Planos, medidas y listas en el mismo sitio',
    description:
      'Adjunta imágenes y planos que salen incluidos en el PDF, además de tablas personalizadas y checklists interactivos.',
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
    title: 'Te avisa si algo quedó confuso',
    description:
      'Detecta textos ambiguos o incompletos y te muestra cómo cada requisito responde a los objetivos del proyecto.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="9 11 12 14 22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
  },
  {
    title: 'Preparado para entregas formales',
    description:
      'Cuando tu proyecto lo necesite, activa glosario, matriz de riesgos, responsables y control de versiones con firmas.',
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
          <p className="eyebrow">ORGANIZA TU PROYECTO</p>
          <h1 id="landing-title" className="landing-title">
            Convierte las ideas de tu proyecto en un plan claro, listo para entregar.
          </h1>
          <p className="landing-subtitle">
            Reúne preguntas, decisiones, prioridades y planos en un solo lugar, y descárgalo en un documento limpio
            para tu equipo, cliente o universidad.
          </p>
          <div className="landing-actions">
            <Link href="/register" className="landing-btn-primary">
              <span>Empezar gratis</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Link>
            <a href="#como-funciona" className="landing-btn-ghost">
              Ver cómo funciona
            </a>
          </div>
          <p className="landing-meta">
            Gratis · Acceso con correo o Google · Tus proyectos son privados
          </p>
        </div>

        <aside className="landing-preview" aria-label="Vista previa de un proyecto en Requisia">
          <header className="landing-preview-header">
            <div className="landing-preview-title-group">
              <span className="landing-preview-eyebrow">PROYECTO DE EJEMPLO</span>
              <strong className="landing-preview-name">Clínica Dental Norte</strong>
            </div>
            <span className="landing-preview-badge">84% listo</span>
          </header>

          <div className="landing-preview-progress" aria-hidden="true">
            <span className="landing-preview-progress-bar" />
          </div>

          <div className="landing-preview-tabs" aria-hidden="true">
            <span>Resumen</span>
            <span className="is-active">Requisitos</span>
            <span>Trazabilidad</span>
            <span>Exportar</span>
          </div>

          <div className="landing-preview-list">
            <article className="landing-preview-card">
              <div className="landing-preview-card-top">
                <code className="landing-preview-code">REQ-001</code>
                <div className="landing-preview-pills">
                  <span className="landing-preview-pill is-accent">Prioridad alta</span>
                  <span className="landing-preview-pill is-success">Listo</span>
                </div>
              </div>
              <p className="landing-preview-statement">
                El paciente debe poder confirmar o reprogramar su cita desde el móvil con al menos 24 horas de
                anticipación.
              </p>
              <div className="landing-preview-tags">
                <span>Confirmado por cliente</span>
                <span>Objetivo 1</span>
              </div>
            </article>

            <article className="landing-preview-card">
              <div className="landing-preview-card-top">
                <code className="landing-preview-code">REQ-002</code>
                <div className="landing-preview-pills">
                  <span className="landing-preview-pill is-info">Prioridad media</span>
                  <span className="landing-preview-pill">En revisión</span>
                </div>
              </div>
              <p className="landing-preview-statement">
                Incluir plano de distribución de consultorios y lista de equipamiento requerido en el anexo técnico.
              </p>
              <div className="landing-preview-tags">
                <span>Plano adjunto</span>
                <span>Checklist 4/4</span>
              </div>
            </article>
          </div>

          <footer className="landing-preview-footer">
            <span className="landing-preview-footer-label">Descarga lista</span>
            <div className="landing-preview-formats">
              <span>PDF A4</span>
              <span>Markdown</span>
              <span>CSV</span>
            </div>
          </footer>
        </aside>
      </section>

      <section id="como-funciona" className="landing-section" aria-labelledby="how-it-works-title">
        <header className="landing-section-header">
          <p className="eyebrow">CÓMO FUNCIONA</p>
          <h2 id="how-it-works-title" className="landing-section-title">
            Tres pasos, sin archivos sueltos.
          </h2>
        </header>

        <ol className="landing-steps">
          {STEPS.map((step) => (
            <li key={step.number} className="landing-step">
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
          <p className="eyebrow">QUÉ PUEDES HACER</p>
          <h2 id="highlights-title" className="landing-section-title">
            Simple para empezar, completo cuando el proyecto crece.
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

      <section className="landing-strip" aria-label="Ámbitos y estándares compatibles">
        <div className="landing-strip-row">
          <span className="landing-strip-label">Funciona para</span>
          <ul className="landing-strip-list is-domains">
            {DOMAINS.map((domain) => (
              <li key={domain}>{domain}</li>
            ))}
          </ul>
        </div>
        <div className="landing-strip-row">
          <span className="landing-strip-label">Normas opcionales</span>
          <ul className="landing-strip-list">
            {STANDARDS.map((item) => (
              <li key={item} className="landing-strip-chip">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="landing-cta" aria-labelledby="landing-cta-title">
        <div className="landing-cta-copy">
          <h2 id="landing-cta-title">Empieza tu próximo proyecto con orden desde el día uno.</h2>
          <p>Crea tu cuenta gratuita en segundos y arma tu primer documento sin hojas sueltas.</p>
        </div>
        <Link href="/register" className="landing-btn-primary">
          Crear cuenta gratis
        </Link>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-brand">
          <BrandLogo size={22} />
          <span>Requisia</span>
          <span className="landing-footer-sep" aria-hidden="true">·</span>
          <span className="landing-footer-note">Organiza, prioriza y entrega los requisitos de tu proyecto</span>
        </div>
      </footer>
    </main>
  );
}
