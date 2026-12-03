import { ImageResponse } from 'next/og';
import { BRAND_COLOR } from '@/lib/site';

export const size = { width: 64, height: 64 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: BRAND_COLOR,
          borderRadius: 14,
          color: 'white',
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: -1,
        }}
      >
        TC
      </div>
    ),
    size,
  );
}
