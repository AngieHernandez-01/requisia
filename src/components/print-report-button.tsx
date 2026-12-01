'use client';

export function PrintReportButton() {
  return (
    <div className="print-report-controls">
      <button className="primary-button" type="button" onClick={() => window.print()}>
        Imprimir o guardar PDF
      </button>
      <p>En el diálogo del navegador, selecciona “Guardar como PDF” y papel A4.</p>
    </div>
  );
}
