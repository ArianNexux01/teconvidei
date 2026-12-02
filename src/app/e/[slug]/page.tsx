import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin, Clock, Shirt } from 'lucide-react';
import { EventGallery, type EventPhoto } from '@/components/event/event-gallery';
import { serverApiUrl } from '@/lib/media';

// A página muda pouco: serve-se de cache e renova-se ao fim de um minuto
export const revalidate = 60;

interface PublicEvent {
  slug: string;
  coupleName1: string;
  coupleName2: string;
  eventType: string;
  weddingDate: string | null;
  ceremonyTime: string | null;
  receptionTime: string | null;
  ceremonyVenue: string | null;
  ceremonyAddress: string | null;
  ceremonyCity: string | null;
  ceremonyGoogleMapsLink: string | null;
  receptionVenue: string | null;
  receptionAddress: string | null;
  receptionCity: string | null;
  receptionGoogleMapsLink: string | null;
  dressCode: string | null;
  story: string | null;
  customMessage: string | null;
  gallery: { uploadsOpen: boolean; moderated: boolean; total: number; photos: EventPhoto[] };
}

async function getEvent(slug: string): Promise<PublicEvent | null> {
  try {
    const response = await fetch(`${serverApiUrl()}/public/events/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`API ${response.status}`);
    return (await response.json()) as PublicEvent;
  } catch (error) {
    // API indisponível: não se mostra "não encontrado", que seria enganador
    if (error instanceof Error && error.message.startsWith('API ')) throw error;
    throw new Error('Não foi possível carregar o evento.');
  }
}

const names = (e: PublicEvent) => `${e.coupleName1} e ${e.coupleName2}`;

function formatDate(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function daysUntil(iso: string | null) {
  if (!iso) return null;
  const target = new Date(iso);
  const today = new Date();
  const diff = Math.ceil((Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate()) -
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86_400_000);
  return diff;
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const event = await getEvent(params.slug).catch(() => null);
  if (!event) return { title: 'Evento não encontrado', robots: { index: false } };
  const date = formatDate(event.weddingDate);
  return {
    title: `${names(event)}${date ? `, ${date}` : ''}`,
    description: `Página do evento de ${names(event)}. Veja os detalhes e partilhe as suas fotos.`,
  };
}

function PlaceCard({
  title,
  venue,
  address,
  city,
  time,
  maps,
}: {
  title: string;
  venue: string | null;
  address: string | null;
  city: string | null;
  time: string | null;
  maps: string | null;
}) {
  if (!venue && !address) return null;
  const safeMaps = maps && /^https?:\/\//i.test(maps) ? maps : null;
  return (
    <div className="rounded-2xl border border-hairline bg-white p-6">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-brand">{title}</p>
      {venue && <h3 className="mt-2 font-display text-2xl text-ink">{venue}</h3>}
      {time && (
        <p className="mt-3 flex items-center gap-2 text-sm text-ink/80">
          <Clock className="h-4 w-4 text-brand" aria-hidden /> {time}
        </p>
      )}
      {(address || city) && (
        <p className="mt-2 flex items-start gap-2 text-sm text-ink/80">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
          <span>{[address, city].filter(Boolean).join(', ')}</span>
        </p>
      )}
      {safeMaps && (
        <a
          href={safeMaps}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block text-sm font-medium text-brand underline underline-offset-4 hover:text-ink"
        >
          Ver no mapa
        </a>
      )}
    </div>
  );
}

export default async function PublicEventPage({ params }: { params: { slug: string } }) {
  const event = await getEvent(params.slug);
  if (!event) notFound();

  const date = formatDate(event.weddingDate);
  const days = daysUntil(event.weddingDate);
  const isWedding = event.eventType === 'WEDDING';

  return (
    <main className="min-h-screen bg-paper text-ink">
      <header className="px-4 pb-14 pt-20 text-center sm:pt-28">
        <p className="text-xs font-medium uppercase tracking-[0.3em] text-brand">
          {isWedding ? 'Vamos casar' : 'Está convidado'}
        </p>
        <h1 className="mx-auto mt-5 max-w-3xl font-display text-5xl leading-tight sm:text-7xl">
          {event.coupleName1}
          <span className="mx-3 text-brand">&amp;</span>
          {event.coupleName2}
        </h1>
        {date && <p className="mt-6 text-lg text-ink/80">{date}</p>}
        {days !== null && days > 0 && (
          <p className="mt-2 text-sm text-ink/60">{days === 1 ? 'Falta 1 dia' : `Faltam ${days} dias`}</p>
        )}
        {days !== null && days === 0 && <p className="mt-2 text-sm font-medium text-brand">É hoje!</p>}
      </header>

      <div className="mx-auto max-w-5xl space-y-16 px-4 pb-20">
        {event.customMessage && (
          <p className="mx-auto max-w-2xl text-center font-display text-xl italic leading-relaxed text-ink/85">
            {event.customMessage}
          </p>
        )}

        {event.story && (
          <section aria-labelledby="historia" className="mx-auto max-w-2xl text-center">
            <h2 id="historia" className="font-display text-3xl">A nossa história</h2>
            <p className="mt-4 whitespace-pre-line leading-relaxed text-ink/80">{event.story}</p>
          </section>
        )}

        <section aria-labelledby="quando-onde" className="space-y-6">
          <h2 id="quando-onde" className="text-center font-display text-3xl">Quando e onde</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <PlaceCard
              title="Cerimónia"
              venue={event.ceremonyVenue}
              address={event.ceremonyAddress}
              city={event.ceremonyCity}
              time={event.ceremonyTime}
              maps={event.ceremonyGoogleMapsLink}
            />
            <PlaceCard
              title="Receção"
              venue={event.receptionVenue}
              address={event.receptionAddress}
              city={event.receptionCity}
              time={event.receptionTime}
              maps={event.receptionGoogleMapsLink}
            />
          </div>
          {event.dressCode && (
            <p className="flex items-center justify-center gap-2 text-sm text-ink/80">
              <Shirt className="h-4 w-4 text-brand" aria-hidden /> Dress code: {event.dressCode}
            </p>
          )}
        </section>

        <section aria-labelledby="galeria" className="space-y-6">
          <div className="text-center">
            <h2 id="galeria" className="font-display text-3xl">Galeria</h2>
            <p className="mt-2 text-sm text-ink/70">Os momentos partilhados por quem esteve connosco.</p>
          </div>
          <EventGallery
            slug={event.slug}
            initialPhotos={event.gallery.photos}
            initialTotal={event.gallery.total}
            uploadsOpen={event.gallery.uploadsOpen}
            moderated={event.gallery.moderated}
          />
        </section>
      </div>

      <footer className="border-t border-hairline px-4 py-8 text-center text-sm text-ink/60">
        Página criada com{' '}
        <Link href="/" className="font-medium text-brand underline underline-offset-4">
          Te Convidei
        </Link>
      </footer>
    </main>
  );
}
