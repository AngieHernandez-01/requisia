'use client';

import { useState } from 'react';

type PreviewTab = 'requirements' | 'traceability' | 'export';

const TABS: readonly { readonly id: PreviewTab; readonly label: string }[] = [
  { id: 'requirements', label: 'Requisitos' },
  { id: 'traceability', label: 'Trazabilidad' },
  { id: 'export', label: 'Exportar' },
];

export function LandingPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('requirements');

  return (
    <aside className="landing-preview" aria-label="Vista previa interactiva de un proyecto en Requisia">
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

      <div className="landing-preview-tabs" role="tablist" aria-label="Vistas del proyecto de ejemplo">
        {TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`preview-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`preview-panel-${tab.id}`}
              className={`landing-preview-tab${selected ? ' is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="landing-preview-body">
        <div
          id="preview-panel-requirements"
          role="tabpanel"
          aria-labelledby="preview-tab-requirements"
          aria-hidden={activeTab !== 'requirements'}
          className={`landing-preview-panel landing-preview-list${activeTab === 'requirements' ? ' is-active' : ''}`}
        >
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

        <div
          id="preview-panel-traceability"
          role="tabpanel"
          aria-labelledby="preview-tab-traceability"
          aria-hidden={activeTab !== 'traceability'}
          className={`landing-preview-panel landing-preview-trace${activeTab === 'traceability' ? ' is-active' : ''}`}
        >
          <p className="landing-preview-summary">
            Cada requisito conectado a un objetivo y a su evidencia.
          </p>
          <table className="landing-preview-table" aria-label="Resumen de trazabilidad">
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Objetivo</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code className="landing-preview-code">REQ-001</code></td>
                <td>Reducir ausencias en citas</td>
                <td><span className="landing-preview-pill is-success">Listo</span></td>
              </tr>
              <tr>
                <td><code className="landing-preview-code">REQ-002</code></td>
                <td>Habilitación de consultorios</td>
                <td><span className="landing-preview-pill is-info">En revisión</span></td>
              </tr>
              <tr>
                <td><code className="landing-preview-code">REQ-003</code></td>
                <td>Recordatorio por correo</td>
                <td><span className="landing-preview-pill is-success">Listo</span></td>
              </tr>
            </tbody>
          </table>
          <p className="landing-preview-note">2 de 2 objetivos cubiertos · 0 dudas bloqueantes</p>
        </div>

        <div
          id="preview-panel-export"
          role="tabpanel"
          aria-labelledby="preview-tab-export"
          aria-hidden={activeTab !== 'export'}
          className={`landing-preview-panel landing-preview-export${activeTab === 'export' ? ' is-active' : ''}`}
        >
          <p className="landing-preview-summary">
            Tu documento se arma automáticamente con todo lo que cargaste:
          </p>
          <ul className="landing-preview-checklist">
            <li>Portada, resumen del proyecto y objetivos</li>
            <li>Requisitos priorizados con planos y tablas incrustados</li>
            <li>Matriz de trazabilidad, glosario y riesgos</li>
            <li>Control de versiones y tabla de firmas</li>
          </ul>
          <div className="landing-preview-export-grid">
            <div className="landing-preview-export-item">
              <strong>PDF A4</strong>
              <span>Listo para imprimir o enviar</span>
            </div>
            <div className="landing-preview-export-item">
              <strong>Markdown</strong>
              <span>Ideal para repos y wikis</span>
            </div>
            <div className="landing-preview-export-item">
              <strong>CSV</strong>
              <span>Abre directo en Excel</span>
            </div>
          </div>
        </div>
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
  );
}
