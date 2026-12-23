'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type {
  RequirementChecklistItem,
  RequirementCustomTable,
  RequirementMeasurement,
} from '../../features/discovery/schema.ts';
import { isImageMimeType } from '../../features/discovery/web.ts';
import { SlideDrawer } from '../ui/slide-drawer.tsx';
import { showToast } from '../ui/toast.tsx';

export interface AttachmentSummary {
  readonly id: string;
  readonly requirementId: number | null;
  readonly title: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function nextId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function RequirementRichBlocksView({
  projectId,
  requirementId,
  measurements,
  checklist,
  customTables,
  attachments,
}: {
  readonly projectId: string;
  readonly requirementId: number;
  readonly measurements: readonly RequirementMeasurement[];
  readonly checklist: readonly RequirementChecklistItem[];
  readonly customTables: readonly RequirementCustomTable[];
  readonly attachments: readonly AttachmentSummary[];
}) {
  const router = useRouter();
  const [localChecklist, setLocalChecklist] = useState<readonly RequirementChecklistItem[]>(checklist);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Sync if props updated from server refresh
  const activeChecklist = togglingId ? localChecklist : checklist;

  const hasContent =
    measurements.length > 0 ||
    activeChecklist.length > 0 ||
    customTables.length > 0 ||
    attachments.length > 0;

  if (!hasContent) return null;

  async function toggleChecklistItem(itemId: string) {
    const updated = activeChecklist.map((item) =>
      item.id === itemId ? { ...item, checked: !item.checked } : item,
    );
    setLocalChecklist(updated);
    setTogglingId(itemId);
    try {
      const response = await fetch(`/api/projects/${projectId}/requirements/${requirementId}/blocks`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ checklist: updated }),
      });
      if (!response.ok) {
        showToast('No se pudo actualizar el checklist.');
      } else {
        router.refresh();
      }
    } catch {
      showToast('Error de red al actualizar el checklist.');
    } finally {
      setTogglingId(null);
    }
  }

  const images = attachments.filter((att) => isImageMimeType(att.mimeType));
  const files = attachments.filter((att) => !isImageMimeType(att.mimeType));

  return (
    <div className="rich-blocks-section">
      {measurements.length > 0 && (
        <div className="rich-block-card">
          <h4 className="rich-block-title">Medidas y parámetros</h4>
          <div className="table-scroll">
            <table className="measurements-table">
              <thead>
                <tr>
                  <th scope="col">Parámetro</th>
                  <th scope="col">Valor</th>
                  <th scope="col">Unidad</th>
                </tr>
              </thead>
              <tbody>
                {measurements.map((m, idx) => (
                  <tr key={`${m.label}-${idx}`}>
                    <td>{m.label}</td>
                    <td className="numeric-cell">{m.value}</td>
                    <td>{m.unit || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeChecklist.length > 0 && (
        <div className="rich-block-card">
          <h4 className="rich-block-title">
            Checklist ({activeChecklist.filter((i) => i.checked).length}/{activeChecklist.length})
          </h4>
          <ul className="checklist-view">
            {activeChecklist.map((item) => (
              <li key={item.id} className={item.checked ? 'checklist-item checked' : 'checklist-item'}>
                <label className="checklist-label">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    disabled={togglingId === item.id}
                    onChange={() => toggleChecklistItem(item.id)}
                  />
                  <span>{item.text}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}

      {customTables.length > 0 &&
        customTables.map((table) => (
          <div key={table.id} className="rich-block-card">
            <h4 className="rich-block-title">{table.title}</h4>
            <div className="table-scroll">
              <table className="custom-data-table">
                <thead>
                  <tr>
                    {table.columns.map((col, colIdx) => (
                      <th key={`${table.id}-col-${colIdx}`} scope="col">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.length > 0 ? (
                    table.rows.map((row, rowIdx) => (
                      <tr key={`${table.id}-row-${rowIdx}`}>
                        {row.map((cell, cellIdx) => (
                          <td key={`${table.id}-cell-${rowIdx}-${cellIdx}`}>{cell || '—'}</td>
                        ))}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={table.columns.length} className="muted">Sin filas registradas</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ))}

      {attachments.length > 0 && (
        <div className="rich-block-card">
          <h4 className="rich-block-title">Planos y archivos adjuntos ({attachments.length})</h4>
          {images.length > 0 && (
            <div className="attachment-gallery">
              {images.map((img) => (
                <figure key={img.id} className="attachment-thumb">
                  <a
                    href={`/api/projects/${projectId}/attachments/${img.id}`}
                    target="_blank"
                    rel="noreferrer"
                    title={`Abrir ${img.title} en tamaño completo`}
                  >
                    <img
                      src={`/api/projects/${projectId}/attachments/${img.id}`}
                      alt={img.title}
                      loading="lazy"
                    />
                  </a>
                  <figcaption>
                    <span className="attachment-caption-title">{img.title}</span>
                    <span className="muted">{formatBytes(img.sizeBytes)}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
          {files.length > 0 && (
            <ul className="attachment-file-list">
              {files.map((file) => (
                <li key={file.id}>
                  <a
                    href={`/api/projects/${projectId}/attachments/${file.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="attachment-file-pill"
                  >
                    <span>{file.title}</span>
                    <span className="muted">({file.fileName} · {formatBytes(file.sizeBytes)})</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export type RequirementBlockTab = 'attachments' | 'measurements' | 'checklist' | 'tables';
type EditorTab = RequirementBlockTab;
const ALL_TABS: readonly EditorTab[] = ['attachments', 'measurements', 'checklist', 'tables'];
const TAB_LABELS: Record<EditorTab, string> = { attachments: 'planos', measurements: 'medidas', checklist: 'checklist', tables: 'tablas' };

export function RequirementBlocksEditor({
  projectId,
  requirementId,
  requirementCode,
  initialMeasurements,
  initialChecklist,
  initialTables,
  attachments,
  enabledTabs = ALL_TABS,
}: {
  readonly projectId: string;
  readonly requirementId: number;
  readonly requirementCode: string;
  readonly initialMeasurements: readonly RequirementMeasurement[];
  readonly initialChecklist: readonly RequirementChecklistItem[];
  readonly initialTables: readonly RequirementCustomTable[];
  readonly attachments: readonly AttachmentSummary[];
  readonly enabledTabs?: readonly EditorTab[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<EditorTab>(enabledTabs[0] ?? 'attachments');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Editable states initialized when opening drawer
  const [measurements, setMeasurements] = useState<RequirementMeasurement[]>([...initialMeasurements]);
  const [checklist, setChecklist] = useState<RequirementChecklistItem[]>([...initialChecklist]);
  const [tables, setTables] = useState<RequirementCustomTable[]>(
    initialTables.map((t) => ({
      id: t.id,
      title: t.title,
      columns: [...t.columns],
      rows: t.rows.map((r) => [...r]),
    })),
  );
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const totalBlocks =
    attachments.length +
    (initialMeasurements.length > 0 ? 1 : 0) +
    (initialChecklist.length > 0 ? 1 : 0) +
    initialTables.length;

  function openDrawer() {
    if (!enabledTabs.includes(tab) && enabledTabs[0]) setTab(enabledTabs[0]);
    setMeasurements([...initialMeasurements]);
    setChecklist([...initialChecklist]);
    setTables(
      initialTables.map((t) => ({
        id: t.id,
        title: t.title,
        columns: [...t.columns],
        rows: t.rows.map((r) => [...r]),
      })),
    );
    setError('');
    setOpen(true);
  }

  async function saveBlocks(payload: Record<string, unknown>, successMsg: string) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/projects/${projectId}/requirements/${requirementId}/blocks`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? 'No se pudieron guardar los cambios.');
        return;
      }
      showToast(successMsg);
      router.refresh();
    } catch {
      setError('Error de red al guardar los cambios.');
    } finally {
      setBusy(false);
    }
  }

  async function handleUpload(event: FormEvent) {
    event.preventDefault();
    if (!uploadFile) {
      setError('Selecciona un archivo (imagen, plano, PDF, CSV o TXT) antes de subir.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('requirementId', String(requirementId));
      if (uploadTitle.trim()) formData.append('title', uploadTitle.trim());

      const response = await fetch(`/api/projects/${projectId}/attachments`, {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? 'No se pudo subir el archivo.');
        return;
      }
      setUploadTitle('');
      setUploadFile(null);
      showToast('Archivo adjuntado correctamente.');
      router.refresh();
    } catch {
      setError('Error de red al subir el archivo.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteAttachment(attachmentId: string) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/projects/${projectId}/attachments/${attachmentId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        setError('No se pudo eliminar el archivo adjunto.');
        return;
      }
      showToast('Archivo eliminado.');
      router.refresh();
    } catch {
      setError('Error de red al eliminar el archivo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="secondary-button rich-blocks-trigger"
        onClick={openDrawer}
        title={`Personalizar (${enabledTabs.map((t) => TAB_LABELS[t]).join(', ')})`}
      >
        <span>Bloques y adjuntos</span>
        {totalBlocks > 0 && <span className="trigger-badge">{totalBlocks}</span>}
      </button>

      <SlideDrawer
        open={open}
        title={`Personalizar ${requirementCode}`}
        onClose={() => setOpen(false)}
      >
        <div className="drawer-tabs" role="tablist" aria-label="Tipos de bloques técnicos">
          {enabledTabs.includes('attachments') && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'attachments'}
              className={tab === 'attachments' ? 'drawer-tab active' : 'drawer-tab'}
              onClick={() => { setTab('attachments'); setError(''); }}
            >
              Planos ({attachments.length})
            </button>
          )}
          {enabledTabs.includes('measurements') && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'measurements'}
              className={tab === 'measurements' ? 'drawer-tab active' : 'drawer-tab'}
              onClick={() => { setTab('measurements'); setError(''); }}
            >
              Medidas ({measurements.length})
            </button>
          )}
          {enabledTabs.includes('checklist') && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'checklist'}
              className={tab === 'checklist' ? 'drawer-tab active' : 'drawer-tab'}
              onClick={() => { setTab('checklist'); setError(''); }}
            >
              Checklist ({checklist.length})
            </button>
          )}
          {enabledTabs.includes('tables') && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'tables'}
              className={tab === 'tables' ? 'drawer-tab active' : 'drawer-tab'}
              onClick={() => { setTab('tables'); setError(''); }}
            >
              Tablas ({tables.length})
            </button>
          )}
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        {tab === 'attachments' && (
          <div className="drawer-section">
            <p className="muted">
              Sube planos, fotos, bocetos o documentos (PNG, JPG, WebP, GIF, PDF, CSV, TXT · máx. 5 MB). Las imágenes se incrustan automáticamente en el PDF exportado.
            </p>
            <form className="drawer-editor-form" onSubmit={handleUpload}>
              <label>
                <span>Título o descripción (opcional)</span>
                <input
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="Ej. Plano eléctrico planta baja"
                  maxLength={160}
                />
              </label>
              <label>
                <span>Archivo</span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.csv,.txt"
                  onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <button type="submit" className="primary-button" disabled={busy}>
                {busy ? 'Subiendo...' : 'Subir archivo'}
              </button>
            </form>

            {attachments.length > 0 && (
              <ul className="drawer-attachment-list">
                {attachments.map((att) => (
                  <li key={att.id} className="drawer-attachment-row">
                    <div>
                      <strong>{att.title}</strong>
                      <span className="muted"> · {att.fileName} ({formatBytes(att.sizeBytes)})</span>
                    </div>
                    <button
                      type="button"
                      className="danger-link-button"
                      disabled={busy}
                      onClick={() => handleDeleteAttachment(att.id)}
                    >
                      Quitar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === 'measurements' && (
          <div className="drawer-section">
            <p className="muted">
              Registra dimensiones, tolerancias, presupuestos o métricas clave en formato estructurado.
            </p>
            <div className="drawer-rows-stack">
              {measurements.map((row, index) => (
                <div key={`m-${index}`} className="measurement-edit-row">
                  <input
                    type="text"
                    aria-label={`Parámetro ${index + 1}`}
                    placeholder="Parámetro (ej. Altura libre)"
                    value={row.label}
                    onChange={(e) =>
                      setMeasurements((prev) =>
                        prev.map((item, i) => (i === index ? { ...item, label: e.target.value } : item)),
                      )
                    }
                  />
                  <input
                    type="text"
                    aria-label={`Valor ${index + 1}`}
                    placeholder="Valor (ej. 2.60)"
                    value={row.value}
                    onChange={(e) =>
                      setMeasurements((prev) =>
                        prev.map((item, i) => (i === index ? { ...item, value: e.target.value } : item)),
                      )
                    }
                  />
                  <input
                    type="text"
                    aria-label={`Unidad ${index + 1}`}
                    placeholder="Unidad (m, kg, ms)"
                    value={row.unit}
                    onChange={(e) =>
                      setMeasurements((prev) =>
                        prev.map((item, i) => (i === index ? { ...item, unit: e.target.value } : item)),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="danger-link-button"
                    onClick={() => setMeasurements((prev) => prev.filter((_, i) => i !== index))}
                    aria-label={`Eliminar medida ${index + 1}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <div className="drawer-actions-row">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setMeasurements((prev) => [...prev, { label: '', value: '', unit: '' }])}
              >
                + Agregar medida
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={busy}
                onClick={() => saveBlocks({ measurements }, 'Medidas guardadas.')}
              >
                {busy ? 'Guardando...' : 'Guardar medidas'}
              </button>
            </div>
          </div>
        )}

        {tab === 'checklist' && (
          <div className="drawer-section">
            <p className="muted">
              Crea una lista de verificación paso a paso. También podrás marcar o desmarcar cada ítem directamente en la tarjeta.
            </p>
            <div className="drawer-rows-stack">
              {checklist.map((item, index) => (
                <div key={item.id} className="checklist-edit-row">
                  <input
                    type="checkbox"
                    aria-label={`Marcar ítem ${index + 1}`}
                    checked={item.checked}
                    onChange={(e) =>
                      setChecklist((prev) =>
                        prev.map((row, i) => (i === index ? { ...row, checked: e.target.checked } : row)),
                      )
                    }
                  />
                  <input
                    type="text"
                    aria-label={`Texto del ítem ${index + 1}`}
                    placeholder="Ej. Verificar resistencia de carga en plano estructural"
                    value={item.text}
                    onChange={(e) =>
                      setChecklist((prev) =>
                        prev.map((row, i) => (i === index ? { ...row, text: e.target.value } : row)),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="danger-link-button"
                    onClick={() => setChecklist((prev) => prev.filter((_, i) => i !== index))}
                    aria-label={`Eliminar ítem ${index + 1}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <div className="drawer-actions-row">
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setChecklist((prev) => [...prev, { id: nextId('chk'), text: '', checked: false }])
                }
              >
                + Agregar ítem
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={busy}
                onClick={() => saveBlocks({ checklist }, 'Checklist guardado.')}
              >
                {busy ? 'Guardando...' : 'Guardar checklist'}
              </button>
            </div>
          </div>
        )}

        {tab === 'tables' && (
          <div className="drawer-section">
            <p className="muted">
              Define tablas a medida (materiales, insumos, roles, cronograma, costos). Se muestran como tablas reales en el PDF y Markdown.
            </p>
            {tables.map((table, tIdx) => (
              <div key={table.id} className="custom-table-editor">
                <div className="custom-table-editor-header">
                  <input
                    type="text"
                    aria-label={`Título de la tabla ${tIdx + 1}`}
                    placeholder="Título de la tabla (ej. Materiales y acabados)"
                    value={table.title}
                    onChange={(e) =>
                      setTables((prev) =>
                        prev.map((t, i) => (i === tIdx ? { ...t, title: e.target.value } : t)),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="danger-link-button"
                    onClick={() => setTables((prev) => prev.filter((_, i) => i !== tIdx))}
                  >
                    Quitar tabla
                  </button>
                </div>

                <div className="table-scroll">
                  <table className="editable-grid-table">
                    <thead>
                      <tr>
                        {table.columns.map((col, cIdx) => (
                          <th key={`${table.id}-h-${cIdx}`}>
                            <div className="col-header-edit">
                              <input
                                type="text"
                                aria-label={`Columna ${cIdx + 1}`}
                                value={col}
                                onChange={(e) =>
                                  setTables((prev) =>
                                    prev.map((t, i) =>
                                      i === tIdx
                                        ? {
                                            ...t,
                                            columns: t.columns.map((c, j) => (j === cIdx ? e.target.value : c)),
                                          }
                                        : t,
                                    ),
                                  )
                                }
                              />
                              {table.columns.length > 1 && (
                                <button
                                  type="button"
                                  className="danger-link-button"
                                  title="Quitar columna"
                                  onClick={() =>
                                    setTables((prev) =>
                                      prev.map((t, i) =>
                                        i === tIdx
                                          ? {
                                              ...t,
                                              columns: t.columns.filter((_, j) => j !== cIdx),
                                              rows: t.rows.map((r) => r.filter((_, j) => j !== cIdx)),
                                            }
                                          : t,
                                      ),
                                    )
                                  }
                                >
                                  ✕
                                </button>
                              )}
                            </div>
                          </th>
                        ))}
                        <th scope="col" className="row-action-col" />
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map((row, rIdx) => (
                        <tr key={`${table.id}-r-${rIdx}`}>
                          {row.map((cell, cIdx) => (
                            <td key={`${table.id}-c-${rIdx}-${cIdx}`}>
                              <input
                                type="text"
                                aria-label={`Fila ${rIdx + 1}, columna ${cIdx + 1}`}
                                value={cell}
                                onChange={(e) =>
                                  setTables((prev) =>
                                    prev.map((t, i) =>
                                      i === tIdx
                                        ? {
                                            ...t,
                                            rows: t.rows.map((r, ri) =>
                                              ri === rIdx
                                                ? r.map((v, ci) => (ci === cIdx ? e.target.value : v))
                                                : r,
                                            ),
                                          }
                                        : t,
                                    ),
                                  )
                                }
                              />
                            </td>
                          ))}
                          <td className="row-action-col">
                            <button
                              type="button"
                              className="danger-link-button"
                              title="Quitar fila"
                              onClick={() =>
                                setTables((prev) =>
                                  prev.map((t, i) =>
                                    i === tIdx ? { ...t, rows: t.rows.filter((_, ri) => ri !== rIdx) } : t,
                                  ),
                                )
                              }
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="drawer-actions-row">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() =>
                      setTables((prev) =>
                        prev.map((t, i) =>
                          i === tIdx
                            ? {
                                ...t,
                                rows: [...t.rows, Array.from({ length: t.columns.length }, () => '')],
                              }
                            : t,
                        ),
                      )
                    }
                  >
                    + Fila
                  </button>
                  {table.columns.length < 10 && (
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() =>
                        setTables((prev) =>
                          prev.map((t, i) =>
                            i === tIdx
                              ? {
                                  ...t,
                                  columns: [...t.columns, `Columna ${t.columns.length + 1}`],
                                  rows: t.rows.map((r) => [...r, '']),
                                }
                              : t,
                          ),
                        )
                      }
                    >
                      + Columna
                    </button>
                  )}
                </div>
              </div>
            ))}

            <div className="drawer-actions-row">
              {tables.length < 5 && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    setTables((prev) => [
                      ...prev,
                      {
                        id: nextId('tbl'),
                        title: `Tabla ${prev.length + 1}`,
                        columns: ['Concepto', 'Detalle'],
                        rows: [['', '']],
                      },
                    ])
                  }
                >
                  + Nueva tabla
                </button>
              )}
              <button
                type="button"
                className="primary-button"
                disabled={busy}
                onClick={() => saveBlocks({ customTables: tables }, 'Tablas guardadas.')}
              >
                {busy ? 'Guardando...' : 'Guardar tablas'}
              </button>
            </div>
          </div>
        )}
      </SlideDrawer>
    </>
  );
}
