import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Church, Clock, MapPin, Navigation, PartyPopper, Shirt, Sparkles, Wine } from 'lucide-react';
import { EventGallery, type EventPhoto } from '@/components/event/event-gallery';
import { LiveCountdown, Reveal, SaveTheDate, ShareButton } from '@/components/event/event-interactions';
import { mediaUrl, serverApiUrl } from '@/lib/media';
import { BASE_OPEN_GRAPH, SITE_URL, jsonLd } from '@/lib/site';
import { type EventTheme, namesFontSize, themeStyle } from './theme';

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
  /** Aspeto do convite escolhido; null quando não foi possível lê-lo (fica o estilo da casa). */
  theme?: EventTheme | null;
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

const names = (e: PublicEvent) => (e.coupleName2 ? `${e.coupleName1} e ${e.coupleName2}` : e.coupleName1);
const initials = (e: PublicEvent) =>
  [e.coupleName1, e.coupleName2].filter((n) => n?.trim()).map((n) => n.trim()[0].toUpperCase());

function formatDate(iso: string | null, withWeekday = false) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('pt-PT', {
    weekday: withWeekday ? 'long' : undefined,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** "16:00", "16h30", "16h" passam a [16, 0], [16, 30], [16, 0]. */
function parseTime(value: string | null): [number, number] | null {
  const match = value?.match(/(\d{1,2})\s*[:hH.]\s*(\d{2})?/);
  if (!match) return null;
  const [h, m] = [Number(match[1]), Number(match[2] ?? 0)];
  return h <= 23 && m <= 59 ? [h, m] : null;
}

/** Hora de Luanda (UTC+1, sem horário de verão) convertida para um instante UTC. */
const LUANDA_UTC_OFFSET = 1;
function instant(dateIso: string, time: [number, number]) {
  const d = new Date(dateIso);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), time[0] - LUANDA_UTC_OFFSET, time[1]));
}

/** Início e fim do evento para a contagem e o calendário. */
function eventWindow(e: PublicEvent) {
  if (!e.weddingDate) return { start: null, end: null, day: null };
  const day = e.weddingDate.slice(0, 10);
  const ceremony = parseTime(e.ceremonyTime);
  const reception = parseTime(e.receptionTime);
  const first = ceremony ?? reception;
  if (!first) return { start: null, end: null, day };

  const start = instant(e.weddingDate, first);
  const receptionStart = reception ? instant(e.weddingDate, reception) : null;
  // A festa costuma durar umas horas depois de a receção começar
  const end =
    receptionStart && receptionStart > start
      ? new Date(receptionStart.getTime() + 5 * 3_600_000)
      : new Date(start.getTime() + 6 * 3_600_000);
  return { start: start.toISOString(), end: end.toISOString(), day };
}

function daysUntil(iso: string | null) {
  if (!iso) return null;
  const target = new Date(iso);
  const today = new Date();
  return Math.ceil(
    (Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate()) -
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
      86_400_000,
  );
}

const KICKER: Record<string, string> = {
  WEDDING: 'Vamos casar',
  BIRTHDAY: 'Vamos celebrar',
  CORPORATE: 'Tem um convite',
  OTHER: 'Está convidado',
};

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const event = await getEvent(params.slug).catch(() => null);
  if (!event) return { title: 'Evento não encontrado', robots: { index: false } };
  const date = formatDate(event.weddingDate);
  const title = `${event.eventType === 'WEDDING' ? 'Casamento de ' : ''}${names(event)}${date ? `, ${date}` : ''}`;
  const place = [event.ceremonyVenue, event.ceremonyCity].filter(Boolean).join(', ');
  const description = (
    event.customMessage?.trim() ||
    [`${event.eventType === 'WEDDING' ? 'Casamento' : 'Evento'} de ${names(event)}${date ? `, a ${date}` : ''}${place ? `, em ${place}` : ''}.`, 'Veja o programa, guarde a data e partilhe as suas fotos.'].join(' ')
  ).slice(0, 160);
  const url = `/e/${event.slug}`;
  return {
    // O nome do evento é o título inteiro; o nome do site vai no fim pelo template
    title,
    description,
    alternates: { canonical: url },
    openGraph: { ...BASE_OPEN_GRAPH, title: names(event), description, url },
    twitter: { card: 'summary_large_image', title: names(event), description },
  };
}

/** Iniciais dos anfitriões num medalhão, como um monograma de convite. */
function Monogram({ letters, size = 'md' }: { letters: string[]; size?: 'sm' | 'md' | 'lg' }) {
  const box = size === 'sm' ? 'h-10 w-10 text-lg' : size === 'lg' ? 'h-28 w-28 text-5xl' : 'h-20 w-20 text-3xl';
  return (
    <span
      aria-hidden
      className={`ev-names inline-flex shrink-0 items-center justify-center rounded-full border border-ev-accent/40 bg-ev-card leading-none ring-4 ring-ev-accent/10 ring-offset-2 ring-offset-ev-bg ${box}`}
    >
      {letters.join(letters.length > 1 ? '·' : '')}
    </span>
  );
}

/** Pequeno ornamento entre secções, na cor de destaque do convite. */
function Flourish() {
  return (
    <div aria-hidden className="flex items-center justify-center gap-3 text-ev-accent/70">
      <span className="h-px w-12 bg-current" />
      <span className="h-1.5 w-1.5 rotate-45 bg-current" />
      <span className="h-px w-12 bg-current" />
    </div>
  );
}

function SectionTitle({ id, kicker, children }: { id: string; kicker?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4 text-center">
      <Flourish />
      {kicker && <p className="ev-label text-xs">{kicker}</p>}
      <h2
        id={id}
        className="ev-names text-[calc(2.25rem*var(--ev-title-scale))] leading-tight sm:text-[calc(3rem*var(--ev-title-scale))]"
      >
        {children}
      </h2>
    </div>
  );
}

interface Stop {
  key: string;
  label: string;
  icon: React.ReactNode;
  time: string | null;
  venue: string | null;
  address: string | null;
  city: string | null;
  maps: string | null;
}

/** Uma paragem do programa: hora, local, como chegar e o mapa. */
function ProgramStop({ stop, last }: { stop: Stop; last: boolean }) {
  const place = [stop.venue, stop.address, stop.city].filter(Boolean).join(', ');
  const safeMaps = stop.maps && /^https?:\/\//i.test(stop.maps) ? stop.maps : null;
  const directions = safeMaps ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
  const embed = `https://maps.google.com/maps?q=${encodeURIComponent(place)}&z=15&output=embed`;

  return (
    <div role="listitem" className="relative grid grid-cols-[3rem_1fr] gap-4 sm:grid-cols-[4rem_1fr] sm:gap-6">
      {/* Linha do tempo */}
      <div className="relative flex justify-center">
        {!last && <span aria-hidden className="absolute bottom-[-2.5rem] top-14 w-px bg-ev-accent/25" />}
        <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-ev-accent/40 bg-ev-card text-ev-accent shadow-[0_10px_30px_-20px_rgba(0,0,0,0.6)] sm:h-14 sm:w-14">
          {stop.icon}
        </span>
      </div>

      <article className="overflow-hidden rounded-[1.75rem] border border-ev-ink/15 bg-ev-card shadow-[0_18px_50px_-36px_rgba(0,0,0,0.45)] backdrop-blur-sm">
        <div className="grid md:grid-cols-[1fr_1.05fr]">
          <div className="p-6 sm:p-7">
            <p className="ev-label text-xs">{stop.label}</p>
            {stop.time && (
              <p className="ev-names mt-2 flex items-center gap-2 text-4xl leading-none">
                <Clock className="h-5 w-5 shrink-0 text-ev-accent" aria-hidden />
                {stop.time}
              </p>
            )}
            {stop.venue && <h3 className="mt-4 text-2xl leading-snug text-ev-ink">{stop.venue}</h3>}
            {(stop.address || stop.city) && (
              <p className="mt-2 flex items-start gap-2 text-base text-ev-ink/75">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-ev-accent" aria-hidden />
                <span>{[stop.address, stop.city].filter(Boolean).join(', ')}</span>
              </p>
            )}
            {place && (
              <a
                href={directions}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-ev-accent px-5 py-2.5 text-sm font-medium text-ev-on-accent transition hover:brightness-110"
              >
                <Navigation className="h-4 w-4" aria-hidden /> Como chegar
              </a>
            )}
          </div>
          {place && (
            <div className="relative min-h-[14rem] border-t border-ev-ink/10 md:border-l md:border-t-0">
              {/* Fundo enquanto o mapa carrega (ou se o Google Maps não abrir): o local escrito */}
              <div
                aria-hidden
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ev-ink/[0.03] px-6 text-center [background-image:radial-gradient(rgb(var(--ev-ink)/0.12)_1px,transparent_1px)] [background-size:14px_14px]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ev-accent text-ev-on-accent shadow-lg">
                  <MapPin className="h-5 w-5" />
                </span>
                <span className="text-sm text-ev-ink/70">{stop.venue ?? place}</span>
              </div>
              <iframe
                title={`Mapa: ${stop.venue ?? place}`}
                src={embed}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0 h-full w-full border-0 grayscale-[35%] contrast-[0.95]"
              />
            </div>
          )}
        </div>
      </article>
    </div>
  );
}

export default async function PublicEventPage({ params }: { params: { slug: string } }) {
  const event = await getEvent(params.slug);
  if (!event) notFound();

  const date = formatDate(event.weddingDate, true);
  const shortDate = formatDate(event.weddingDate);
  const days = daysUntil(event.weddingDate);
  const upcoming = days !== null && days >= 0;
  const isWedding = event.eventType === 'WEDDING';
  const theme = event.theme ?? null;
  const backdrop = theme
    ? mediaUrl(`/public/events/${encodeURIComponent(event.slug)}/backdrop?v=${encodeURIComponent(theme.backdropVersion)}`)
    : null;
  const kicker = KICKER[event.eventType] ?? KICKER.OTHER;
  const where = [event.ceremonyVenue, event.ceremonyCity].filter(Boolean).join(' · ');
  const letters = initials(event);
  const title = names(event);
  const when = eventWindow(event);

  const calendar = {
    slug: event.slug,
    title: isWedding ? `Casamento de ${title}` : title,
    start: when.start,
    end: when.end,
    date: when.day,
    location: [event.ceremonyVenue, event.ceremonyAddress, event.ceremonyCity].filter(Boolean).join(', '),
    url: `${SITE_URL}/e/${event.slug}`,
  };

  const stops: Stop[] = [
    {
      key: 'ceremony',
      label: isWedding ? 'Cerimónia' : 'Início',
      icon: isWedding ? <Church className="h-5 w-5" aria-hidden /> : <Sparkles className="h-5 w-5" aria-hidden />,
      time: event.ceremonyTime,
      venue: event.ceremonyVenue,
      address: event.ceremonyAddress,
      city: event.ceremonyCity,
      maps: event.ceremonyGoogleMapsLink,
    },
    {
      key: 'reception',
      label: isWedding ? 'Receção' : 'Festa',
      icon: isWedding ? <Wine className="h-5 w-5" aria-hidden /> : <PartyPopper className="h-5 w-5" aria-hidden />,
      time: event.receptionTime,
      venue: event.receptionVenue,
      address: event.receptionAddress,
      city: event.receptionCity,
      maps: event.receptionGoogleMapsLink,
    },
  ].filter((s) => s.venue || s.address);

  const nav = [
    event.story ? { href: '#historia', label: isWedding ? 'A nossa história' : 'Sobre' } : null,
    stops.length || event.dressCode ? { href: '#programa', label: 'Programa' } : null,
    { href: '#galeria', label: 'Galeria' },
  ].filter((item): item is { href: string; label: string } => item !== null);

  // Dados estruturados do evento (data, local e organizadores) para os motores de pesquisa
  const firstStop = stops[0];
  const structuredData = event.weddingDate
    ? {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: calendar.title,
        url: calendar.url,
        description: event.customMessage?.trim() || undefined,
        startDate: when.start ?? when.day,
        endDate: when.end ?? undefined,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        image: [`${SITE_URL}/e/${event.slug}/opengraph-image`],
        organizer: [event.coupleName1, event.coupleName2]
          .filter((n) => n?.trim())
          .map((name) => ({ '@type': 'Person', name: name.trim() })),
        location: firstStop
          ? {
              '@type': 'Place',
              name: firstStop.venue ?? firstStop.address,
              address: {
                '@type': 'PostalAddress',
                streetAddress: firstStop.address ?? undefined,
                addressLocality: firstStop.city ?? undefined,
                addressCountry: 'AO',
              },
            }
          : undefined,
      }
    : null;

  return (
    <main
      className="ev-theme relative min-h-screen overflow-x-clip bg-ev-bg font-ev-body text-ev-ink"
      style={theme ? themeStyle(theme) : undefined}
    >
      {theme?.fontLinks.map((href) => <link key={href} rel="stylesheet" href={href} />)}
      {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structuredData)} />}

      {/* Barra fixa: monograma, atalhos e partilha */}
      <nav
        aria-label="Secções da página"
        className="sticky top-0 z-30 border-b border-ev-ink/10 bg-ev-bg/80 backdrop-blur-md"
      >
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <a href="#inicio" className="flex min-w-0 items-center gap-3">
            <Monogram letters={letters} size="sm" />
            <span className="ev-names hidden truncate text-xl sm:block">{title}</span>
          </a>
          <div className="flex items-center gap-1 sm:gap-2">
            <ul className="hidden items-center gap-1 md:flex">
              {nav.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="rounded-full px-3 py-1.5 text-sm text-ev-ink/75 transition hover:bg-ev-ink/5 hover:text-ev-ink">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <ShareButton title={title} compact />
          </div>
        </div>
      </nav>

      {backdrop && theme ? (
        <header id="inicio" className="relative scroll-mt-14 px-4 pb-6 pt-10 sm:pt-14">
          {/* A arte do convite, desfocada, envolve o topo da página */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[60rem] bg-cover bg-top opacity-50 blur-3xl [mask-image:linear-gradient(to_bottom,black_35%,transparent)]"
            style={{ backgroundImage: `url("${backdrop}")` }}
          />
          <div className="relative mx-auto aspect-[794/1123] w-full max-w-[34rem] overflow-hidden rounded-md shadow-[0_45px_90px_-45px_rgba(0,0,0,0.55)] [container-type:inline-size]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={backdrop} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-x-[13%] inset-y-[17%] flex flex-col items-center justify-center text-center">
              <p className="ev-label text-[max(10px,2.3cqw)]">{kicker}</p>
              <h1
                className="ev-names mt-[5cqw] leading-[1.08]"
                style={{ fontSize: `${namesFontSize(theme, event.coupleName1, event.coupleName2)}cqw` }}
              >
                <span className="block">{event.coupleName1}</span>
                {event.coupleName2 && (
                  <>
                    <span className="my-[1cqw] block text-[0.55em] text-ev-accent">&amp;</span>
                    <span className="block">{event.coupleName2}</span>
                  </>
                )}
              </h1>
              {shortDate && <p className="mt-[6cqw] text-[max(15px,3.9cqw)] text-ev-ink">{shortDate}</p>}
              {where && <p className="ev-label mt-[2cqw] text-[max(10px,2.1cqw)]">{where}</p>}
            </div>
          </div>
        </header>
      ) : (
        <header id="inicio" className="scroll-mt-14 px-4 pb-6 pt-20 text-center sm:pt-28">
          <p className="ev-label text-xs">{kicker}</p>
          <h1 className="ev-names mx-auto mt-5 max-w-3xl text-5xl leading-tight sm:text-7xl">
            {event.coupleName1}
            {event.coupleName2 && (
              <>
                <span className="mx-3 text-ev-accent">&amp;</span>
                {event.coupleName2}
              </>
            )}
          </h1>
          {date && <p className="mt-6 text-lg text-ev-ink/80 first-letter:uppercase">{date}</p>}
        </header>
      )}

      {/* Contagem e ações logo abaixo do convite */}
      <section aria-label="Contagem decrescente" className="relative mx-auto max-w-3xl space-y-6 px-4 pb-6 pt-6">
        {upcoming && date && (
          <p className="text-center text-lg text-ev-ink/80 first-letter:uppercase">
            {date}
            {event.ceremonyTime && `, às ${event.ceremonyTime}`}
          </p>
        )}
        {upcoming && (when.start || when.day) && <LiveCountdown start={when.start ?? `${when.day}T00:00:00Z`} />}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {upcoming && <SaveTheDate event={calendar} />}
          <ShareButton title={title} />
        </div>
      </section>

      <div className="relative mx-auto max-w-5xl space-y-24 px-4 pb-24 pt-12">
        {event.customMessage && (
          <Reveal>
            <figure className="relative mx-auto max-w-3xl rounded-[2rem] border border-ev-ink/10 bg-ev-card px-6 pb-10 pt-16 text-center shadow-[0_24px_60px_-44px_rgba(0,0,0,0.5)] backdrop-blur-sm sm:px-14">
              <span aria-hidden className="ev-names absolute left-1/2 top-3 h-12 -translate-x-1/2 overflow-hidden text-8xl leading-[0.9] text-ev-accent">
                &ldquo;
              </span>
              <blockquote className="text-xl italic leading-relaxed text-ev-ink/90 sm:text-2xl">{event.customMessage}</blockquote>
              <figcaption className="ev-names mt-6 text-2xl text-ev-accent">{title}</figcaption>
            </figure>
          </Reveal>
        )}

        {event.story && (
          <Reveal>
            <section id="historia" aria-labelledby="historia-titulo" className="scroll-mt-20">
              <div className="mx-auto grid max-w-4xl items-center gap-10 md:grid-cols-[auto_1fr]">
                <div className="flex justify-center">
                  <Monogram letters={letters} size="lg" />
                </div>
                <div className="space-y-5 text-center md:text-left">
                  <p className="ev-label text-xs">{isWedding ? 'Como tudo começou' : 'Sobre o evento'}</p>
                  <h2
                    id="historia-titulo"
                    className="ev-names text-[calc(2.25rem*var(--ev-title-scale))] leading-tight sm:text-[calc(3rem*var(--ev-title-scale))]"
                  >
                    {isWedding ? 'A nossa história' : 'Sobre nós'}
                  </h2>
                  <p className="whitespace-pre-line text-lg leading-relaxed text-ev-ink/80 md:first-letter:float-left md:first-letter:mr-2 md:first-letter:font-ev-display md:first-letter:text-6xl md:first-letter:leading-[0.85] md:first-letter:text-ev-accent">
                    {event.story}
                  </p>
                </div>
              </div>
            </section>
          </Reveal>
        )}

        {(stops.length > 0 || event.dressCode) && (
          <section id="programa" aria-labelledby="programa-titulo" className="scroll-mt-20 space-y-10">
            <Reveal>
              <SectionTitle id="programa-titulo" kicker={isWedding ? 'O grande dia' : 'O dia'}>
                Programa
              </SectionTitle>
              {date && <p className="mt-3 text-center text-base text-ev-ink/70 first-letter:uppercase">{date}</p>}
            </Reveal>

            {stops.length > 0 && (
              <div role="list" className="mx-auto max-w-4xl space-y-10">
                {stops.map((stop, index) => (
                  <Reveal key={stop.key}>
                    <ProgramStop stop={stop} last={index === stops.length - 1} />
                  </Reveal>
                ))}
              </div>
            )}

            {event.dressCode && (
              <Reveal>
                <div className="mx-auto flex max-w-xl items-center gap-5 rounded-[1.75rem] border border-dashed border-ev-accent/40 bg-ev-card px-6 py-5 backdrop-blur-sm">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ev-accent/10 text-ev-accent">
                    <Shirt className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <p className="ev-label text-xs">Dress code</p>
                    <p className="mt-1 text-xl text-ev-ink">{event.dressCode}</p>
                  </div>
                </div>
              </Reveal>
            )}
          </section>
        )}

        <section id="galeria" aria-labelledby="galeria-titulo" className="scroll-mt-20 space-y-8">
          <Reveal>
            <SectionTitle id="galeria-titulo" kicker="Momentos">
              Galeria
            </SectionTitle>
            <p className="mt-3 text-center text-base text-ev-ink/70">
              {event.gallery.total > 0
                ? 'Os momentos partilhados por quem esteve connosco.'
                : 'Esteve connosco? Partilhe aqui as suas fotos do dia.'}
            </p>
          </Reveal>
          <EventGallery
            slug={event.slug}
            initialPhotos={event.gallery.photos}
            initialTotal={event.gallery.total}
            uploadsOpen={event.gallery.uploadsOpen}
            moderated={event.gallery.moderated}
          />
        </section>

        {/* Despedida: o monograma, os nomes e a data, como o verso de um convite */}
        <Reveal>
          <section aria-label="Despedida" className="mx-auto max-w-2xl space-y-6 text-center">
            <Flourish />
            <div className="flex justify-center">
              <Monogram letters={letters} />
            </div>
            <p className="ev-names text-[calc(2.5rem*var(--ev-title-scale))] leading-tight sm:text-[calc(3.5rem*var(--ev-title-scale))]">
              {upcoming ? (isWedding ? 'Contamos convosco' : 'Contamos consigo') : 'Obrigado por fazerem parte'}
            </p>
            {shortDate && <p className="ev-label text-xs">{shortDate}</p>}
            {upcoming && (
              <div className="pt-2">
                <SaveTheDate event={calendar} variant="outline" />
              </div>
            )}
          </section>
        </Reveal>
      </div>

      <footer className="relative border-t border-ev-ink/10 px-4 py-8 text-center text-sm text-ev-ink/60">
        Página criada com{' '}
        <Link href="/" className="font-medium text-ev-accent underline underline-offset-4">
          Te Convidei
        </Link>
      </footer>
    </main>
  );
}
