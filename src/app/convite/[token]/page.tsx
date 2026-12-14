'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CalendarHeart, Church, Clock, ExternalLink, Heart, MapPin, RotateCcw, Shirt, Wine } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { mediaUrl } from '@/lib/media';
import { SITE_URL } from '@/lib/site';
import { daysUntil, eventWindow, formatDate } from '@/lib/event-dates';
import { LiveCountdown, Reveal, SaveTheDate } from '@/components/event/event-interactions';
import { Bloom, FloralCorner, PetalRain, Sprig } from '@/components/invite/flowers';
import { type EventTheme, namesFontSize, themeStyle } from '@/app/e/[slug]/theme';

interface InviteData {
  guest: {
    firstName: string;
    lastName: string;
    rsvpStatus: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'MAYBE';
    plusOne: boolean;
    plusOneName: string | null;
  };
  wedding: {
    coupleName1: string;
    coupleName2: string;
    eventType: string;
    weddingDate: string | null;
    ceremonyTime: string | null;
    ceremonyVenue: string | null;
    ceremonyAddress: string | null;
    ceremonyCity: string | null;
    ceremonyGoogleMapsLink: string | null;
    receptionTime: string | null;
    receptionVenue: string | null;
    receptionAddress: string | null;
    receptionCity: string | null;
    receptionGoogleMapsLink: string | null;
    dressCode: string | null;
    customMessage: string | null;
    /** Endereço do site do casamento (/e/slug), só quando a página pública está ligada. */
    siteSlug: string | null;
  };
  theme: EventTheme | null;
}

/** closed: envelope fechado; opening: a aba abre e a carta sobe; open: o convite completo. */
type Phase = 'closed' | 'opening' | 'open';

const OPEN_MS = 2400;

/** "Ana", "Ana e Paulo" ou "Ana e acompanhante". */
const guestLine = (g: InviteData['guest']) =>
  g.plusOne ? `${g.firstName} e ${g.plusOneName?.trim() || 'acompanhante'}` : g.firstName;

const initials = (w: InviteData['wedding']) =>
  [w.coupleName1, w.coupleName2].filter((n) => n?.trim()).map((n) => n.trim()[0].toUpperCase());

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** A frente do convite: a arte do modelo com os nomes por cima, ou um cartão da casa com flores. */
function InvitationFace({ data, backdrop, compact = false }: { data: InviteData; backdrop: string | null; compact?: boolean }) {
  const { wedding, theme } = data;
  const isWedding = wedding.eventType === 'WEDDING';
  const date = formatDate(wedding.weddingDate);
  const fontSize = theme ? namesFontSize(theme, wedding.coupleName1, wedding.coupleName2) : 11;

  return (
    <div className="relative h-full w-full overflow-hidden bg-ev-bg [container-type:inline-size]">
      {backdrop ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={backdrop} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
      ) : (
        <>
          <div aria-hidden className="absolute inset-[4cqw] border border-ev-accent/30" />
          <div aria-hidden className="absolute -left-[6cqw] -top-[6cqw]">
            <Bloom size={180} />
          </div>
          <div aria-hidden className="absolute -bottom-[6cqw] -right-[6cqw]">
            <Bloom size={150} tone={1} />
          </div>
        </>
      )}
      <div className={`absolute inset-x-[13%] flex flex-col items-center justify-center text-center ${compact ? 'inset-y-[12%]' : 'inset-y-[17%]'}`}>
        <p className="ev-label text-[max(9px,2.3cqw)]">{isWedding ? 'Vamos casar' : 'Vamos celebrar'}</p>
        <h1 className="ev-names mt-[5cqw] leading-[1.08]" style={{ fontSize: `${fontSize}cqw` }}>
          <span className="block">{wedding.coupleName1}</span>
          {wedding.coupleName2 && (
            <>
              <span className="my-[1cqw] block text-[0.55em] text-ev-accent">&amp;</span>
              <span className="block">{wedding.coupleName2}</span>
            </>
          )}
        </h1>
        {date && <p className="mt-[6cqw] text-[max(13px,3.9cqw)] text-ev-ink">{date}</p>}
      </div>
    </div>
  );
}

/** O envelope fechado, com a aba, o selo de cera e a carta lá dentro. */
function Envelope({
  data,
  backdrop,
  phase,
  onOpen,
}: {
  data: InviteData;
  backdrop: string | null;
  phase: Phase;
  onOpen: () => void;
}) {
  const [flapBehind, setFlapBehind] = useState(false);
  const letters = initials(data.wedding);

  useEffect(() => {
    if (phase !== 'opening') return;
    // A meio da rotação a aba passa para trás da carta, para a carta poder sair
    const timer = setTimeout(() => setFlapBehind(true), 450);
    return () => clearTimeout(timer);
  }, [phase]);

  return (
    <div className="flex flex-col items-center gap-8">
      {/* O nome sai de cena quando a aba abre, para a aba não o tapar */}
      <div className={`text-center transition-opacity duration-500 ${phase === 'closed' ? 'opacity-100' : 'opacity-0'}`}>
        <p className="ev-label text-xs">Um convite especial para</p>
        <p className="ev-names mt-3 text-[calc(2.4rem*var(--ev-title-scale))] leading-tight sm:text-[calc(3rem*var(--ev-title-scale))]">{guestLine(data.guest)}</p>
      </div>

      <div className={`relative ${phase === 'closed' ? 'invite-float' : ''}`} style={{ perspective: '1400px' }}>
        <div
          className={`relative aspect-[1.45] w-[min(86vw,26rem)] ${phase !== 'closed' ? 'invite-open' : ''}`}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Fundo do envelope, com o forro rendado à vista quando a aba abre */}
          <div className="absolute inset-0 rounded-md bg-ev-bg shadow-[0_40px_80px_-40px_rgba(0,0,0,0.55)]">
            <div className="absolute inset-0 rounded-md bg-ev-accent/25" />
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 h-[58%] opacity-60 [background-image:radial-gradient(rgb(255_255_255/0.6)_1.5px,transparent_1.5px)] [background-size:12px_12px]"
            />
          </div>

          {/* A carta: sobe quando o envelope abre */}
          <div className="invite-letter absolute inset-x-[6%] bottom-[5%] top-[6%] z-10 overflow-hidden rounded-sm shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)]">
            <InvitationFace data={data} backdrop={backdrop} compact />
          </div>

          {/* Bolso da frente: cobre a carta dos lados e por baixo */}
          <div
            aria-hidden
            className="absolute inset-0 z-20 rounded-md bg-ev-bg"
            style={{ clipPath: 'polygon(0 0, 50% 54%, 100% 0, 100% 100%, 0 100%)' }}
          >
            <div className="absolute inset-0 bg-ev-accent/[0.14]" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/[0.06] to-transparent" />
          </div>

          {/* A aba: roda para cima e passa para trás da carta */}
          <div
            aria-hidden
            className={`invite-flap absolute inset-x-0 top-0 h-[58%] ${flapBehind ? 'z-[5]' : 'z-30'}`}
            style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
          >
            <div className="absolute inset-0 rounded-t-md bg-ev-bg" />
            <div className="absolute inset-0 rounded-t-md bg-ev-accent/[0.22]" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-black/[0.06]" />
          </div>

          {/* Selo de cera com o monograma: é o botão que abre */}
          <button
            type="button"
            onClick={onOpen}
            disabled={phase !== 'closed'}
            aria-label="Abrir o convite"
            className={`invite-seal ${phase === 'closed' ? 'invite-pulse' : ''} absolute left-1/2 top-[58%] z-40 flex h-[4.5rem] w-[4.5rem] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-ev-on-accent shadow-[0_8px_20px_-6px_rgba(0,0,0,0.5)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ev-accent/40`}
            style={{ background: 'radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.35), rgb(var(--ev-accent)) 45%, rgb(var(--ev-accent) / 0.85) 100%)' }}
          >
            <span aria-hidden className="absolute inset-[5px] rounded-full border border-white/30" />
            <span className="ev-names relative text-2xl leading-none !text-ev-on-accent">{letters.join('')}</span>
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpen}
        disabled={phase !== 'closed'}
        className={`inline-flex items-center gap-2 rounded-full bg-ev-accent px-6 py-3 text-sm font-medium text-ev-on-accent shadow-[0_14px_30px_-18px_rgba(0,0,0,0.6)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ev-accent focus-visible:ring-offset-2 focus-visible:ring-offset-ev-bg ${phase === 'closed' ? '' : 'opacity-0'}`}
      >
        <Heart className="h-4 w-4" aria-hidden /> Abrir o convite
      </button>
    </div>
  );
}

interface Place {
  key: string;
  label: string;
  icon: React.ReactNode;
  time: string | null;
  venue: string | null;
  address: string | null;
  city: string | null;
  maps: string | null;
}

/** Um local do dia (igreja ou copo d'água): hora, morada e o botão para o mapa. */
function PlaceCard({ place }: { place: Place }) {
  const where = [place.venue, place.address, place.city].filter(Boolean).join(', ');
  const safeMaps = place.maps && /^https?:\/\//i.test(place.maps) ? place.maps : null;
  const mapsUrl = safeMaps ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`;

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-ev-ink/10 bg-ev-card p-7 text-center shadow-[0_24px_60px_-44px_rgba(0,0,0,0.5)] backdrop-blur-sm">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-ev-accent/40 bg-ev-bg text-ev-accent">{place.icon}</span>
      <p className="ev-label mt-5 text-xs">{place.label}</p>
      {place.time && (
        <p className="ev-names mt-3 flex items-center justify-center gap-2 text-4xl leading-none">
          <Clock className="h-5 w-5 shrink-0 text-ev-accent" aria-hidden />
          {place.time}
        </p>
      )}
      {place.venue && <h3 className="mt-4 text-2xl leading-snug text-ev-ink">{place.venue}</h3>}
      {(place.address || place.city) && (
        <p className="mt-2 flex items-start justify-center gap-2 text-base text-ev-ink/75">
          <MapPin className="mt-1 h-4 w-4 shrink-0 text-ev-accent" aria-hidden />
          <span>{[place.address, place.city].filter(Boolean).join(', ')}</span>
        </p>
      )}
      <div className="mt-auto pt-6">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-ev-accent/50 px-5 py-2.5 text-sm font-medium text-ev-accent transition hover:bg-ev-accent hover:text-ev-on-accent"
        >
          <MapPin className="h-4 w-4" aria-hidden /> Ver no mapa
        </a>
      </div>
    </article>
  );
}

/** O convite aberto: a frente do convite, a frase, os locais, a confirmação e o site. */
function OpenedInvitation({ data, backdrop, token, onReplay }: { data: InviteData; backdrop: string | null; token: string; onReplay: () => void }) {
  const { wedding, guest } = data;
  const isWedding = wedding.eventType === 'WEDDING';
  const title = wedding.coupleName2 ? `${wedding.coupleName1} e ${wedding.coupleName2}` : wedding.coupleName1;
  const longDate = formatDate(wedding.weddingDate, true);
  const days = daysUntil(wedding.weddingDate);
  const upcoming = days !== null && days >= 0;
  const when = eventWindow(wedding);
  const siteUrl = wedding.siteSlug ? `/e/${wedding.siteSlug}` : null;

  const places: Place[] = [
    {
      key: 'ceremony',
      label: isWedding ? 'Cerimónia' : 'Início',
      icon: <Church className="h-6 w-6" aria-hidden />,
      time: wedding.ceremonyTime,
      venue: wedding.ceremonyVenue,
      address: wedding.ceremonyAddress,
      city: wedding.ceremonyCity,
      maps: wedding.ceremonyGoogleMapsLink,
    },
    {
      key: 'reception',
      label: isWedding ? "Copo d'água" : 'Festa',
      icon: <Wine className="h-6 w-6" aria-hidden />,
      time: wedding.receptionTime,
      venue: wedding.receptionVenue,
      address: wedding.receptionAddress,
      city: wedding.receptionCity,
      maps: wedding.receptionGoogleMapsLink,
    },
  ].filter((p) => p.venue || p.address);

  const calendar = {
    slug: 'convite',
    title: isWedding ? `Casamento de ${title}` : title,
    start: when.start,
    end: when.end,
    date: when.day,
    location: [wedding.ceremonyVenue, wedding.ceremonyAddress, wedding.ceremonyCity].filter(Boolean).join(', '),
    url: siteUrl ? `${SITE_URL}${siteUrl}` : SITE_URL,
  };

  const answered = guest.rsvpStatus !== 'PENDING';
  const rsvpText: Record<InviteData['guest']['rsvpStatus'], string> = {
    PENDING: 'A vossa presença é o nosso melhor presente. Diga-nos se vem, leva só um minuto.',
    ACCEPTED: 'Já confirmou a presença. Na página de confirmação está o seu passe de entrada, com o QR Code.',
    DECLINED: 'Indicou que não pode vir. Se os planos mudarem, ainda vai a tempo de alterar a resposta.',
    MAYBE: 'Indicou que ainda não sabe. Quando souber, confirme aqui.',
  };

  return (
    <div className="relative">
      <header className="relative px-4 pb-10 pt-28 sm:pt-16">
        <FloralCorner className="-left-12 -top-14 sm:-left-4 sm:-top-6" size={200} />
        <FloralCorner className="-right-12 -top-14 sm:-right-4 sm:-top-6" size={200} mirror />
        <p className="invite-rise relative mx-auto max-w-[17rem] text-center ev-label text-xs leading-relaxed sm:max-w-none">Para {guestLine(guest)}</p>
        <div
          className="invite-rise relative mx-auto mt-6 aspect-[794/1123] w-full max-w-[30rem] overflow-hidden rounded-md shadow-[0_45px_90px_-45px_rgba(0,0,0,0.6)]"
          style={{ animationDelay: '0.1s' }}
        >
          <InvitationFace data={data} backdrop={backdrop} />
        </div>
      </header>

      <div className="relative mx-auto max-w-5xl space-y-20 px-4 pb-20">
        {wedding.customMessage && (
          <Reveal>
            <figure className="relative mx-auto max-w-3xl overflow-hidden rounded-[2rem] border border-ev-ink/10 bg-ev-card px-6 pb-12 pt-16 text-center shadow-[0_24px_60px_-44px_rgba(0,0,0,0.5)] backdrop-blur-sm sm:px-14">
              <Sprig width={170} className="absolute -left-4 top-3 opacity-90" />
              <Sprig width={170} flip className="absolute -right-4 top-3 opacity-90" />
              <span aria-hidden className="ev-names absolute left-1/2 top-4 h-12 -translate-x-1/2 overflow-hidden text-8xl leading-[0.9] text-ev-accent">
                &ldquo;
              </span>
              <blockquote className="relative text-xl italic leading-relaxed text-ev-ink/90 sm:text-2xl">{wedding.customMessage}</blockquote>
              <figcaption className="ev-names mt-6 text-2xl text-ev-accent">{title}</figcaption>
            </figure>
          </Reveal>
        )}

        {longDate && (
          <Reveal>
            <section aria-labelledby="data-titulo" className="space-y-6 text-center">
              <CalendarHeart className="mx-auto h-8 w-8 text-ev-accent" aria-hidden />
              <h2 id="data-titulo" className="ev-names text-[calc(2.25rem*var(--ev-title-scale))] leading-tight first-letter:uppercase sm:text-[calc(3rem*var(--ev-title-scale))]">
                {longDate}
              </h2>
              {upcoming && (when.start || when.day) && <LiveCountdown start={when.start ?? `${when.day}T00:00:00Z`} />}
              {upcoming && <SaveTheDate event={calendar} />}
            </section>
          </Reveal>
        )}

        {places.length > 0 && (
          <section aria-labelledby="locais-titulo" className="space-y-8">
            <Reveal>
              <h2 id="locais-titulo" className="ev-names text-center text-[calc(2.25rem*var(--ev-title-scale))] leading-tight sm:text-[calc(3rem*var(--ev-title-scale))]">
                Onde nos encontramos
              </h2>
            </Reveal>
            <div className={`mx-auto grid gap-6 ${places.length > 1 ? 'max-w-4xl md:grid-cols-2' : 'max-w-md'}`}>
              {places.map((place) => (
                <Reveal key={place.key} className="h-full">
                  <PlaceCard place={place} />
                </Reveal>
              ))}
            </div>
            {wedding.dressCode && (
              <Reveal>
                <p className="mx-auto flex max-w-md items-center justify-center gap-3 text-center text-lg text-ev-ink/85">
                  <Shirt className="h-5 w-5 shrink-0 text-ev-accent" aria-hidden />
                  <span>
                    <span className="ev-label mr-2 text-xs">Traje</span>
                    {wedding.dressCode}
                  </span>
                </p>
              </Reveal>
            )}
          </section>
        )}

        <Reveal>
          <section aria-labelledby="rsvp-titulo" className="relative mx-auto max-w-2xl overflow-hidden rounded-[2.25rem] border border-ev-accent/30 bg-ev-card px-6 py-14 text-center shadow-[0_30px_70px_-45px_rgba(0,0,0,0.55)] backdrop-blur-sm">
            <div aria-hidden className="absolute -left-10 -top-10 opacity-90">
              <Bloom size={130} />
            </div>
            <div aria-hidden className="absolute -bottom-12 -right-8 opacity-90">
              <Bloom size={150} tone={1} />
            </div>
            <p className="ev-label relative text-xs">{answered ? 'A sua resposta' : 'Confirmação'}</p>
            <h2 id="rsvp-titulo" className="ev-names relative mt-3 text-[calc(2.4rem*var(--ev-title-scale))] leading-tight sm:text-[calc(3rem*var(--ev-title-scale))]">
              {guest.rsvpStatus === 'ACCEPTED' ? 'Contamos consigo' : 'Vem celebrar connosco?'}
            </h2>
            <p className="relative mx-auto mt-4 max-w-md text-base leading-relaxed text-ev-ink/80">{rsvpText[guest.rsvpStatus]}</p>
            <Link
              href={`/rsvp/${token}`}
              className="relative mt-8 inline-flex items-center gap-2 rounded-full bg-ev-accent px-8 py-3.5 text-base font-medium text-ev-on-accent shadow-[0_14px_30px_-18px_rgba(0,0,0,0.6)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ev-accent focus-visible:ring-offset-2 focus-visible:ring-offset-ev-bg"
            >
              <Heart className="h-4 w-4" aria-hidden />
              {guest.rsvpStatus === 'ACCEPTED' ? 'Ver o meu passe de entrada' : answered ? 'Alterar a resposta' : 'Confirmar presença'}
            </Link>
          </section>
        </Reveal>

        {siteUrl && (
          <Reveal>
            <section aria-labelledby="site-titulo" className="mx-auto max-w-xl space-y-4 text-center">
              <h2 id="site-titulo" className="ev-names text-[calc(2rem*var(--ev-title-scale))] leading-tight">
                O nosso site
              </h2>
              <p className="text-base text-ev-ink/75">A nossa história, o programa completo e a galeria de fotografias do dia.</p>
              <Link
                href={siteUrl}
                className="inline-flex items-center gap-2 rounded-full border border-ev-accent/50 px-6 py-3 text-sm font-medium text-ev-accent transition hover:bg-ev-accent hover:text-ev-on-accent"
              >
                Visitar o site do casamento <ExternalLink className="h-4 w-4" aria-hidden />
              </Link>
            </section>
          </Reveal>
        )}

        <div className="flex justify-center">
          <button type="button" onClick={onReplay} className="inline-flex items-center gap-2 text-sm text-ev-ink/60 underline underline-offset-4 hover:text-ev-accent">
            <RotateCcw className="h-4 w-4" aria-hidden /> Abrir o envelope outra vez
          </button>
        </div>
      </div>

      <footer className="relative border-t border-ev-ink/10 px-4 py-8 text-center text-sm text-ev-ink/60">
        Convite criado com{' '}
        <Link href="/" className="font-medium text-ev-accent underline underline-offset-4">
          Te Convidei
        </Link>
      </footer>
    </div>
  );
}

export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<InviteData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('closed');
  const [envelopeKey, setEnvelopeKey] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    let cancelled = false;
    api
      .get<InviteData>(`/invite/${token}`)
      .then(({ data }) => !cancelled && setData(data))
      .catch((err) => {
        if (cancelled) return;
        setError(
          err?.response?.status === 404
            ? 'Este convite não foi encontrado. Confirme se abriu o link completo que recebeu.'
            : apiErrorMessage(err, 'Não foi possível carregar o convite. Tente novamente dentro de instantes.'),
        );
      });
    return () => {
      cancelled = true;
      clearTimeout(timer.current);
    };
  }, [token]);

  const open = useCallback(() => {
    if (reducedMotion()) {
      setPhase('open');
      return;
    }
    setPhase('opening');
    timer.current = setTimeout(() => {
      setPhase('open');
      window.scrollTo({ top: 0 });
    }, OPEN_MS);
  }, []);

  const replay = useCallback(() => {
    clearTimeout(timer.current);
    setEnvelopeKey((k) => k + 1);
    setPhase('closed');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const theme = data?.theme ?? null;
  const backdrop = theme ? mediaUrl(`/invite/${encodeURIComponent(token)}/backdrop?v=${encodeURIComponent(theme.backdropVersion)}`) : null;

  return (
    <main className="ev-theme relative min-h-screen overflow-x-clip bg-ev-bg font-ev-body text-ev-ink" style={theme ? themeStyle(theme) : undefined}>
      {theme?.fontLinks.map((href) => <link key={href} rel="stylesheet" href={href} />)}

      {/* A arte do convite, desfocada, envolve a página */}
      {backdrop && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-40 blur-3xl"
          style={{ backgroundImage: `url("${backdrop}")` }}
        />
      )}

      <PetalRain active={phase !== 'closed'} />

      {error ? (
        <div role="alert" className="relative mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
          <Bloom size={110} />
          <h1 className="ev-names mt-6 text-3xl">Convite não encontrado</h1>
          <p className="mt-3 text-ev-ink/75">{error}</p>
        </div>
      ) : !data ? (
        <div className="relative flex min-h-screen flex-col items-center justify-center gap-4" role="status">
          <Bloom size={90} className="animate-spin [animation-duration:6s]" />
          <p className="ev-label text-xs">A preparar o seu convite</p>
        </div>
      ) : phase === 'open' ? (
        <OpenedInvitation data={data} backdrop={backdrop} token={token} onReplay={replay} />
      ) : (
        <div
          className={`relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-16 transition-opacity duration-700 ${phase === 'opening' ? 'opacity-0' : 'opacity-100'}`}
          // O envelope só se desvanece depois de a carta sair
          style={{ transitionDelay: phase === 'opening' ? '1700ms' : '0ms' }}
        >
          <FloralCorner className="-left-12 -top-12" size={280} />
          <FloralCorner className="-right-12 -top-12" size={280} mirror />
          <FloralCorner className="-bottom-16 -left-16" size={240} rotate={-90} />
          <FloralCorner className="-bottom-16 -right-16" size={240} rotate={90} mirror />
          <Envelope key={envelopeKey} data={data} backdrop={backdrop} phase={phase} onOpen={open} />
        </div>
      )}
    </main>
  );
}
