'use client';

import { useEffect, useRef, useState } from 'react';
import { CalendarPlus, Check, Link2, Share2 } from 'lucide-react';

/** Contagem decrescente ao vivo. Só aparece depois de montar, para não divergir do HTML do servidor. */
export function LiveCountdown({ start }: { start: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const target = new Date(start).getTime();
  const diff = now === null ? null : target - now;

  if (diff !== null && diff <= 0) {
    // O dia chegou (ou já passou há poucas horas): sem relógio a zeros
    return diff > -12 * 3_600_000 ? <p className="ev-label text-center text-sm">É hoje</p> : null;
  }

  const parts =
    diff === null
      ? null
      : [
          { value: Math.floor(diff / 86_400_000), label: 'dias' },
          { value: Math.floor(diff / 3_600_000) % 24, label: 'horas' },
          { value: Math.floor(diff / 60_000) % 60, label: 'minutos' },
          { value: Math.floor(diff / 1000) % 60, label: 'segundos' },
        ];

  return (
    <div role="timer" aria-label="Tempo até ao evento" className="flex justify-center gap-2 sm:gap-4">
      {(parts ?? [{ label: 'dias' }, { label: 'horas' }, { label: 'minutos' }, { label: 'segundos' }]).map((part) => (
        <div
          key={part.label}
          className="flex min-w-0 max-w-[4.5rem] flex-1 flex-col items-center rounded-2xl border border-ev-ink/10 bg-ev-card px-2 py-3 shadow-[0_14px_40px_-30px_rgba(0,0,0,0.5)] backdrop-blur-sm sm:w-24 sm:max-w-none sm:flex-none sm:py-4"
        >
          <span className="ev-names text-3xl leading-none tabular-nums sm:text-4xl" aria-hidden={parts === null}>
            {'value' in part ? String(part.value).padStart(2, '0') : '--'}
          </span>
          <span className="ev-label mt-2 text-[10px] sm:text-[11px]">{part.label}</span>
        </div>
      ))}
    </div>
  );
}

interface CalendarEvent {
  slug: string;
  title: string;
  /** Início em ISO (UTC) quando há hora; senão só o dia (YYYY-MM-DD). */
  start: string | null;
  end: string | null;
  date: string | null;
  location: string;
  url: string;
}

const icsText = (value: string) => value.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
const icsUtc = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');

function buildIcs(event: CalendarEvent) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Te Convidei//Evento//PT',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.slug}@teconvidei`,
    `DTSTAMP:${icsUtc(new Date().toISOString())}`,
  ];
  if (event.start && event.end) {
    lines.push(`DTSTART:${icsUtc(event.start)}`, `DTEND:${icsUtc(event.end)}`);
  } else if (event.date) {
    // Dia inteiro: o fim é o dia seguinte (exclusivo)
    const day = event.date.replace(/-/g, '');
    const next = new Date(`${event.date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    lines.push(`DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replace(/-/g, '')}`);
  }
  lines.push(
    `SUMMARY:${icsText(event.title)}`,
    event.location ? `LOCATION:${icsText(event.location)}` : '',
    `DESCRIPTION:${icsText(event.url)}`,
    `URL:${event.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  );
  return lines.filter(Boolean).join('\r\n');
}

function googleCalendarUrl(event: CalendarEvent) {
  const dates =
    event.start && event.end
      ? `${icsUtc(event.start)}/${icsUtc(event.end)}`
      : event.date
        ? `${event.date.replace(/-/g, '')}/${event.date.replace(/-/g, '')}`
        : '';
  const params = new URLSearchParams({ action: 'TEMPLATE', text: event.title, details: event.url, location: event.location });
  if (dates) params.set('dates', dates);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

const pill =
  'inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ev-accent focus-visible:ring-offset-2 focus-visible:ring-offset-ev-bg';

/** Guardar a data: ficheiro .ics (telemóvel, Outlook, Apple) ou Google Calendar. */
export function SaveTheDate({ event, variant = 'solid' }: { event: CalendarEvent; variant?: 'solid' | 'outline' }) {
  if (!event.date) return null;

  const download = () => {
    const blob = new Blob([buildIcs(event)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${event.slug}.ics`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        onClick={download}
        className={`${pill} ${
          variant === 'solid'
            ? 'bg-ev-accent text-ev-on-accent shadow-[0_14px_30px_-18px_rgba(0,0,0,0.6)] hover:brightness-110'
            : 'border border-ev-accent/50 text-ev-accent hover:bg-ev-accent hover:text-ev-on-accent'
        }`}
      >
        <CalendarPlus className="h-4 w-4" aria-hidden /> Guardar a data
      </button>
      <a
        href={googleCalendarUrl(event)}
        target="_blank"
        rel="noopener noreferrer"
        className="px-2 py-2 text-sm text-ev-ink/70 underline underline-offset-4 hover:text-ev-accent"
      >
        Google Calendar
      </a>
    </div>
  );
}

/** Partilhar a página: a folha de partilha do telemóvel, ou copiar o link. */
export function ShareButton({ title, compact = false }: { title: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // cancelado pelo utilizador: não faz nada
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copie o link da página:', url);
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      aria-label={compact ? 'Partilhar a página' : undefined}
      className={`${pill} ${compact ? 'px-3 py-2' : ''} border border-ev-ink/15 bg-ev-card text-ev-ink hover:border-ev-accent/50 hover:text-ev-accent`}
    >
      {copied ? <Check className="h-4 w-4" aria-hidden /> : compact ? <Share2 className="h-4 w-4" aria-hidden /> : <Link2 className="h-4 w-4" aria-hidden />}
      {!compact && (copied ? 'Link copiado' : 'Partilhar')}
      {compact && copied && <span className="text-xs">Copiado</span>}
    </button>
  );
}

/**
 * Entrada suave quando a secção aparece no ecrã. O servidor manda o conteúdo visível; só depois de
 * montar, e se o utilizador não pediu menos movimento, esconde o que ainda está abaixo da dobra.
 */
export function Reveal({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'static' | 'hidden' | 'shown'>('static');

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    setState('hidden');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState('shown');
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`${className} ${
        state === 'static' ? '' : 'transition-all duration-700 ease-out'
      } ${state === 'hidden' ? 'translate-y-6 opacity-0' : 'translate-y-0 opacity-100'}`}
    >
      {children}
    </div>
  );
}
