'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight, Calendar, Check, ExternalLink, Globe, Heart, Loader2, MapPin, Pencil, Table2, Users, Wallet,
} from 'lucide-react';
import { budgetApi } from '@/lib/api-client';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from '@/contexts/auth-context';
import { useGuests, useInvitations, useMyWedding, useTables } from '@/hooks/use-event-data';
import { Guest, guestName, initials, inviteState, seatsTaken } from '@/lib/guests';
import { Button } from '@/components/ui/button';
import { Petal, softHeroClass } from '@/components/ui/petal';

const EVENT_LABEL: Record<string, string> = {
  WEDDING: 'Casamento',
  BIRTHDAY: 'Aniversário',
  CORPORATE: 'Evento de empresa',
  OTHER: 'Evento',
};

function daysUntil(date?: string | null): number | null {
  if (!date) return null;
  const target = new Date(date);
  const today = new Date();
  target.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export default function DashboardPage() {
  const { user } = useAuth();
  const isCouple = user?.role === 'COUPLE_ADMIN';
  const { data: wedding, isLoading } = useMyWedding();
  const { data: guests = [] } = useGuests(isCouple ? wedding?.id : undefined);
  const { data: tables = [] } = useTables(isCouple ? wedding?.id : undefined);
  const { data: invitations = [] } = useInvitations(isCouple ? wedding?.id : undefined);
  const { data: budget } = useQuery({
    queryKey: ['budget-summary', wedding?.id],
    queryFn: async () => (await budgetApi.getSummary(wedding.id)).data,
    enabled: isCouple && !!wedding?.id,
  });

  if (!isCouple) {
    return (
      <div className="rounded-[1.5rem] border border-hairline/70 bg-white p-5 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-8">
        <h1 className="font-display text-2xl sm:text-3xl">Bem-vindo</h1>
        <p className="mt-2 text-ink-soft">Use o menu para gerir o seu perfil e os contratos.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-ink-soft" aria-label="A carregar" />
      </div>
    );
  }

  // Conta sem evento (contas antigas): o evento configura-se no mesmo assistente do registo
  if (!wedding) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blush text-brand">
          <Heart className="h-7 w-7 text-brand" aria-hidden />
        </div>
        <h1 className="mb-2 font-display text-2xl sm:text-3xl">Ainda não tem um evento</h1>
        <p className="mb-6 text-ink-soft">
          Configure o tipo de evento, a data, o local e o modelo do convite. Leva poucos minutos e pode alterar tudo depois.
        </p>
        <Button asChild>
          <Link href="/auth/register">Configurar o meu evento</Link>
        </Button>
      </div>
    );
  }

  const sendingIds = new Set(invitations.filter((i) => i.status === 'SENDING').flatMap((i) => i.guests.map((g) => g.id)));
  const states = guests.map((g) => inviteState(g, sendingIds));
  const notInvited = states.filter((s) => s === 'not_invited' || s === 'no_contact').length;
  // Para a barra, cada convidado conta numa só fatia: quem já respondeu (mesmo sem convite) sai de "Por convidar"
  const notInvitedNoAnswer = guests.filter(
    (g, i) => (states[i] === 'not_invited' || states[i] === 'no_contact') && (g.rsvpStatus === 'PENDING' || g.rsvpStatus === 'MAYBE'),
  ).length;
  const accepted = guests.filter((g) => g.rsvpStatus === 'ACCEPTED');
  const declined = guests.filter((g) => g.rsvpStatus === 'DECLINED').length;
  const waiting = guests.filter((g, i) => (states[i] === 'sent' || states[i] === 'sending') && (g.rsvpStatus === 'PENDING' || g.rsvpStatus === 'MAYBE')).length;
  const expected = seatsTaken(accepted);

  const coming = guests.filter((g) => g.rsvpStatus !== 'DECLINED');
  const capacity = tables.reduce((s, t) => s + t.capacity, 0);
  const seated = tables.reduce((s, t) => s + seatsTaken(t.guests), 0);
  const unseatedConfirmed = accepted.filter((g) => !g.tableId).length;

  const days = daysUntil(wedding.weddingDate);
  const venue = wedding.venueName || wedding.ceremonyVenue || wedding.receptionVenue;
  const names = [wedding.coupleName1, wedding.coupleName2].filter(Boolean).join(' & ');

  const steps = [
    {
      done: !!wedding.weddingDate && !!venue,
      title: 'Data e local do evento',
      text: 'Os convites mostram a data, a hora e o local.',
      href: '/dashboard/wedding',
      cta: 'Completar detalhes',
    },
    {
      done: guests.length > 0,
      title: 'Lista de convidados',
      text: 'Adicione um a um ou cole a lista inteira.',
      href: '/dashboard/guests',
      cta: 'Adicionar convidados',
    },
    {
      done: guests.length > 0 && notInvited === 0,
      title: 'Enviar os convites',
      text:
        notInvited > 0 && guests.length > 0
          ? `${notInvited} ${notInvited === 1 ? 'convidado ainda não recebeu' : 'convidados ainda não receberam'} o convite.`
          : 'Por SMS e email, com link para confirmar presença.',
      href: '/dashboard/guests?filtro=por-convidar',
      cta: 'Enviar convites',
    },
    {
      done: tables.length > 0 && coming.length > 0 && coming.every((g) => g.tableId),
      title: 'Sentar os convidados',
      text: (() => {
        if (tables.length === 0) return 'Crie as mesas e distribua os convidados.';
        const left = coming.filter((g) => !g.tableId).length;
        return left === 1 ? '1 convidado ainda sem mesa.' : `${left} convidados ainda sem mesa.`;
      })(),
      href: '/dashboard/seating',
      cta: 'Organizar mesas',
    },
    {
      done: !!wedding.publicPageEnabled,
      title: 'Página do evento',
      text: 'Um endereço para partilhar com os detalhes e a galeria.',
      href: '/dashboard/public-page',
      cta: 'Ativar página',
    },
    {
      done: (budget?.totalEstimated ?? 0) > 0,
      title: 'Orçamento',
      text: 'Registe os custos previstos e o que já foi pago.',
      href: '/dashboard/budget',
      cta: 'Começar orçamento',
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const nextStep = steps.find((s) => !s.done);

  const recent = [...guests]
    .filter((g) => g.rsvpStatus === 'ACCEPTED' || g.rsvpStatus === 'DECLINED')
    .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Cabeçalho do evento */}
      <section className={softHeroClass}>
        <Petal className="absolute -right-12 -top-16 h-52 w-52 text-blush-deep/45" />
        <div className="relative flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:p-10">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">{EVENT_LABEL[wedding.eventType] ?? 'Evento'}</p>
            <h1 className="mt-2 break-words font-display text-3xl leading-tight text-ink sm:text-5xl">{names}</h1>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <Calendar className="h-4 w-4 shrink-0" aria-hidden />
                {wedding.weddingDate
                  ? new Date(wedding.weddingDate).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
                  : 'Data por definir'}
                {wedding.ceremonyTime && `, ${wedding.ceremonyTime}`}
              </span>
              {venue && (
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                  {venue}
                </span>
              )}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline" className="bg-white/70">
                <Link href="/dashboard/wedding">
                  <Pencil className="mr-2 h-4 w-4" /> Editar evento
                </Link>
              </Button>
              {wedding.publicPageEnabled && wedding.slug && (
                <Button asChild size="sm" variant="ghost">
                  <a href={`/e/${wedding.slug}`} target="_blank" rel="noopener noreferrer">
                    <Globe className="mr-2 h-4 w-4" /> Ver página <ExternalLink className="ml-1 h-3 w-3" />
                  </a>
                </Button>
              )}
            </div>
          </div>

          {days !== null && (
            <div className="shrink-0 rounded-[1.5rem] bg-white/85 px-5 py-4 text-center sm:px-7 sm:py-5 shadow-[0_18px_40px_-24px_rgba(168,58,90,0.5)] ring-1 ring-blush-deep/60 backdrop-blur">
              {days > 0 ? (
                <>
                  <p className="font-display text-4xl leading-none text-brand sm:text-5xl">{days}</p>
                  <p className="mt-1 text-sm text-ink-soft">{days === 1 ? 'dia para o grande dia' : 'dias para o grande dia'}</p>
                </>
              ) : days === 0 ? (
                <p className="font-display text-3xl text-brand">É hoje!</p>
              ) : (
                <p className="text-sm text-ink-soft">O evento já aconteceu</p>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* Próximos passos */}
        <section className="rounded-[1.75rem] border border-hairline/70 bg-white p-5 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-xl sm:text-2xl">Próximos passos</h2>
            <span className="text-sm text-ink-soft">
              {doneCount} de {steps.length}
            </span>
          </div>
          <div className="mt-3 h-1.5 rounded-full bg-paper" aria-hidden>
            <div className="h-1.5 rounded-full bg-sage transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
          </div>

          <ol className="mt-5 space-y-1">
            {steps.map((step) => {
              const isNext = step === nextStep;
              return (
                <li key={step.title}>
                  <Link
                    href={step.href}
                    className={`group flex items-start gap-3 rounded-2xl px-3 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                      isNext ? 'bg-brand/5 ring-1 ring-brand/20' : 'hover:bg-paper'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                        step.done ? 'border-sage bg-sage text-white' : isNext ? 'border-brand' : 'border-hairline'
                      }`}
                      aria-hidden
                    >
                      {step.done && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block font-medium ${step.done ? 'text-ink-soft line-through decoration-hairline' : 'text-ink'}`}>
                        {step.title}
                        <span className="sr-only">{step.done ? ' (feito)' : ' (por fazer)'}</span>
                      </span>
                      {!step.done && <span className="block text-sm text-ink-soft">{step.text}</span>}
                    </span>
                    {isNext && (
                      <span className="hidden shrink-0 items-center gap-1 self-center text-sm font-medium text-brand sm:inline-flex">
                        {step.cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Respostas */}
        <section className="rounded-[1.75rem] border border-hairline/70 bg-white p-5 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl sm:text-2xl">Respostas</h2>
            <Link href="/dashboard/guests" className="text-sm font-medium text-brand hover:underline">
              Ver convidados
            </Link>
          </div>

          {guests.length === 0 ? (
            <EmptyHint icon={<Users className="h-5 w-5" />} text="Ainda sem convidados." href="/dashboard/guests" cta="Começar a lista" />
          ) : (
            <>
              <p className="mt-4">
                <span className="font-display text-4xl leading-none sm:text-5xl">{expected}</span>
                <span className="ml-2 text-ink-soft">{expected === 1 ? 'pessoa confirmada' : 'pessoas confirmadas'}</span>
              </p>
              <StackedBar
                total={guests.length}
                parts={[
                  { value: accepted.length, className: 'bg-emerald-500', label: 'Confirmaram', href: '/dashboard/guests?filtro=confirmaram' },
                  { value: waiting, className: 'bg-amber-400', label: 'Aguardam', href: '/dashboard/guests?filtro=aguardam' },
                  { value: declined, className: 'bg-rose-400', label: 'Não vêm', href: '/dashboard/guests?filtro=nao-vem' },
                  { value: notInvitedNoAnswer, className: 'bg-sand', label: 'Por convidar', href: '/dashboard/guests?filtro=por-convidar' },
                ]}
              />

              {recent.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Últimas respostas</h3>
                  <ul className="mt-2 space-y-2">
                    {recent.map((guest) => (
                      <RecentRow key={guest.id} guest={guest} />
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-[1.75rem] border border-hairline/70 bg-white p-5 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl sm:text-2xl">Mesas</h2>
            <Link href="/dashboard/seating" className="text-sm font-medium text-brand hover:underline">
              Organizar
            </Link>
          </div>
          {tables.length === 0 ? (
            <EmptyHint icon={<Table2 className="h-5 w-5" />} text="Ainda sem mesas." href="/dashboard/seating" cta="Criar mesas" />
          ) : (
            <>
              <p className="mt-4">
                <span className="font-display text-3xl leading-none sm:text-4xl">{seated}</span>
                <span className="ml-2 text-ink-soft">de {capacity} lugares ocupados, em {tables.length} {tables.length === 1 ? 'mesa' : 'mesas'}</span>
              </p>
              <div className="mt-3 h-2 rounded-full bg-paper" aria-hidden>
                <div className="h-2 rounded-full bg-sage" style={{ width: `${capacity ? Math.min(seated / capacity, 1) * 100 : 0}%` }} />
              </div>
              <p className={`mt-3 text-sm ${unseatedConfirmed > 0 ? 'text-amber-800' : 'text-ink-soft'}`}>
                {unseatedConfirmed > 0
                  ? `${unseatedConfirmed} ${unseatedConfirmed === 1 ? 'confirmado ainda sem mesa' : 'confirmados ainda sem mesa'}.`
                  : 'Todos os confirmados têm lugar.'}
              </p>
            </>
          )}
        </section>

        <section className="rounded-[1.75rem] border border-hairline/70 bg-white p-5 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl sm:text-2xl">Orçamento</h2>
            <Link href="/dashboard/budget" className="text-sm font-medium text-brand hover:underline">
              Abrir
            </Link>
          </div>
          {!budget || budget.totalEstimated === 0 ? (
            <EmptyHint icon={<Wallet className="h-5 w-5" />} text="Ainda sem custos registados." href="/dashboard/budget" cta="Começar orçamento" />
          ) : (
            <>
              <p className="mt-4">
                <span className="break-words font-display text-3xl leading-none sm:text-4xl">{formatCurrency(budget.totalPaid)}</span>
                <span className="ml-2 text-ink-soft">pagos de {formatCurrency(Math.max(budget.totalActual, budget.totalEstimated))}</span>
              </p>
              <div className="mt-3 h-2 rounded-full bg-paper" aria-hidden>
                <div
                  className="h-2 rounded-full bg-brand"
                  style={{ width: `${Math.min(budget.totalPaid / Math.max(budget.totalActual, budget.totalEstimated, 1), 1) * 100}%` }}
                />
              </div>
              <p className="mt-3 text-sm text-ink-soft">Previsto: {formatCurrency(budget.totalEstimated)}</p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function StackedBar({ total, parts }: { total: number; parts: { value: number; className: string; label: string; href: string }[] }) {
  return (
    <div className="mt-4">
      <div className="flex h-3 overflow-hidden rounded-full bg-paper" aria-hidden>
        {parts.map((part) =>
          part.value > 0 ? <div key={part.label} className={part.className} style={{ width: `${(part.value / total) * 100}%` }} /> : null,
        )}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
        {parts.map((part) => (
          <li key={part.label}>
            <Link href={part.href} className="flex min-h-[40px] items-center gap-2 rounded-md px-1 py-1 hover:bg-paper sm:min-h-0 sm:py-0.5">
              <span className={`h-2.5 w-2.5 rounded-full ${part.className}`} aria-hidden />
              <span className="text-ink-soft">{part.label}</span>
              <span className="ml-auto font-medium">{part.value}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RecentRow({ guest }: { guest: Guest }) {
  const yes = guest.rsvpStatus === 'ACCEPTED';
  return (
    <li className="flex items-center gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blush text-[11px] font-semibold text-brand" aria-hidden>
        {initials(guest)}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm">
        {guestName(guest)}
        {guest.plusOne && yes && <span className="text-ink-soft"> +1</span>}
      </span>
      <span className={`text-xs font-medium ${yes ? 'text-emerald-700' : 'text-rose-700'}`}>{yes ? 'Vem' : 'Não vem'}</span>
    </li>
  );
}

function EmptyHint({ icon, text, href, cta }: { icon: React.ReactNode; text: string; href: string; cta: string }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-blush-soft px-4 py-4 text-sm">
      <span className="text-ink-soft" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1 text-ink-soft">{text}</span>
      <Link href={href} className="font-medium text-brand hover:underline">
        {cta}
      </Link>
    </div>
  );
}
