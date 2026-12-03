import { ImageResponse } from 'next/og';
import { serverApiUrl } from '@/lib/media';
import { BRAND_COLOR, PAPER_COLOR } from '@/lib/site';
import type { EventTheme } from './theme';

export const alt = 'Convite do evento';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 3600;

interface OgEvent {
  slug: string;
  coupleName1: string;
  coupleName2: string;
  eventType: string;
  weddingDate: string | null;
  ceremonyVenue: string | null;
  ceremonyCity: string | null;
  theme?: (EventTheme & { backdropVersion: string }) | null;
}

async function load(slug: string) {
  const api = serverApiUrl();
  const response = await fetch(`${api}/public/events/${encodeURIComponent(slug)}`, { next: { revalidate: 3600 } });
  if (!response.ok) return null;
  const event = (await response.json()) as OgEvent;

  // A arte do convite vai embutida: o gerador da imagem não precisa de chegar à API
  let art: string | null = null;
  if (event.theme) {
    const image = await fetch(
      `${api}/public/events/${encodeURIComponent(slug)}/backdrop?v=${encodeURIComponent(event.theme.backdropVersion)}`,
      { next: { revalidate: 3600 } },
    ).catch(() => null);
    if (image?.ok) art = `data:image/jpeg;base64,${Buffer.from(await image.arrayBuffer()).toString('base64')}`;
  }
  return { event, art };
}

export default async function EventOpengraphImage({ params }: { params: { slug: string } }) {
  const data = await load(params.slug).catch(() => null);
  const event = data?.event;

  const names = event ? (event.coupleName2 ? `${event.coupleName1} & ${event.coupleName2}` : event.coupleName1) : 'Te Convidei';
  const date = event?.weddingDate
    ? new Date(event.weddingDate).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    : null;
  const place = [event?.ceremonyVenue, event?.ceremonyCity].filter(Boolean).join(' · ');
  const theme = event?.theme ?? null;
  const background = theme?.background ?? PAPER_COLOR;
  const ink = theme?.names.color ?? '#221C1A';
  const body = theme?.body.color ?? '#5B504B';
  const accent = theme?.accent ?? BRAND_COLOR;
  const kicker = event?.eventType === 'WEDDING' ? 'Vamos casar' : 'Está convidado';

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background, color: ink }}>
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '0 72px',
            gap: 22,
          }}
        >
          <div style={{ fontSize: 26, letterSpacing: 6, textTransform: 'uppercase', color: accent }}>{kicker}</div>
          <div style={{ fontSize: names.length > 22 ? 64 : 80, fontWeight: 700, lineHeight: 1.05, letterSpacing: -1 }}>{names}</div>
          <div style={{ width: 96, height: 4, background: accent, borderRadius: 2 }} />
          {date && <div style={{ fontSize: 36, color: body }}>{date}</div>}
          {place && <div style={{ fontSize: 28, color: body }}>{place}</div>}
          <div style={{ marginTop: 18, fontSize: 22, color: body, opacity: 0.8 }}>Te Convidei</div>
        </div>
        {data?.art && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data.art} alt="" width={446} height={630} style={{ objectFit: 'cover', height: '100%' }} />
        )}
      </div>
    ),
    size,
  );
}
