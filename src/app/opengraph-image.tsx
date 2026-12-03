import { ImageResponse } from 'next/og';
import { BRAND_COLOR, PAPER_COLOR } from '@/lib/site';

export const alt = 'Te Convidei: convites, confirmações e entrada com QR Code para o seu evento';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const POINTS = ['Convites com QR Code', 'Confirmação de presença', 'Entrada validada no telemóvel'];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background: PAPER_COLOR,
          color: '#221C1A',
          borderTop: `14px solid ${BRAND_COLOR}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 16,
              background: BRAND_COLOR,
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 34,
              fontWeight: 700,
            }}
          >
            TC
          </div>
          <div style={{ fontSize: 40, fontWeight: 700 }}>Te Convidei</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5, maxWidth: 980 }}>
            Convites, confirmações e entrada para o seu evento
          </div>
          <div style={{ fontSize: 30, color: '#5B504B' }}>Casamentos e outros eventos em Angola. Comece grátis.</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {POINTS.map((point) => (
            <div
              key={point}
              style={{
                display: 'flex',
                alignItems: 'center',
                flexShrink: 0,
                whiteSpace: 'nowrap',
                padding: '10px 22px',
                borderRadius: 999,
                background: '#F6E6EA',
                color: BRAND_COLOR,
                fontSize: 23,
                fontWeight: 600,
              }}
            >
              {point}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
