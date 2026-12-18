import { ImageResponse } from 'next/og';

export const alt = 'Requisia · Gestión de requisitos y especificación SRS (ISO/IEC/IEEE 29148)';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const BADGES = [
  'ISO/IEC/IEEE 29148',
  'ISO 25010:2023',
  'Matriz RTM',
  'MoSCoW · RICE · RAG',
  'SRS · PDF / MD / CSV',
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #312e81 100%)',
          color: '#f8fafc',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '30px',
              fontWeight: 800,
              color: '#ffffff',
              boxShadow: '0 10px 30px rgba(79, 70, 229, 0.45)',
            }}
          >
            R
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '32px', fontWeight: 700, letterSpacing: '-0.02em' }}>
              Requisia
            </span>
            <span style={{ fontSize: '16px', color: '#a5b4fc', letterSpacing: '0.06em' }}>
              INGENIERÍA DE REQUISITOS
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '960px' }}>
          <div
            style={{
              fontSize: '56px',
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: '-0.03em',
              color: '#ffffff',
            }}
          >
            De problemas difusos a especificaciones SRS trazables y verificables.
          </div>
          <div
            style={{
              fontSize: '24px',
              lineHeight: 1.45,
              color: '#cbd5e1',
            }}
          >
            Levantamiento estructurado, evidencia, glosario, riesgos, dependencias y exportación profesional en PDF, Markdown y CSV.
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          {BADGES.map((badge) => (
            <div
              key={badge}
              style={{
                padding: '10px 18px',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(165, 180, 252, 0.35)',
                color: '#e0e7ff',
                fontSize: '18px',
                fontWeight: 600,
              }}
            >
              {badge}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
