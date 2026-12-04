'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { Check, Loader2, Mail, Printer } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { useEntitlements } from '@/hooks/use-entitlements';
import { useWedding } from '@/hooks/use-wedding';
import { Petal, softHeroClass } from '@/components/ui/petal';

interface Plan {
  code: string;
  name: string;
  description: string | null;
  priceKz: number;
  maxGuests: number | null;
  maxPhotos: number | null;
  includedPrints: number;
  features: string[];
}

interface CustomPricing {
  enabled: boolean;
  baseKz: number;
  guestPriceKz: number;
  printPriceKz: number;
  minGuests: number;
  maxGuests: number;
  maxPrints: number;
  maxPhotos: number | null;
  printedInvitePriceKz: number;
}

interface Payment {
  id: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'EXPIRED';
  method: 'GPO' | 'REF';
  amountKz: number;
  paymentUrl: string | null;
  referenceEntity: string | null;
  referenceNumber: string | null;
}

interface Limits {
  priceKz: number;
  maxGuests: number | null;
  maxPhotos: number | null;
  includedPrints: number;
}

/** O que vai ser pago: um plano do catálogo ou o pacote montado pelo cliente. */
type Choice =
  | { kind: 'plan'; plan: Plan; amountKz: number }
  | { kind: 'custom'; guests: number; prints: number; amountKz: number };

const PENDING_KEY = 'tc_pending_payment';

const formatKz = (value: number) => `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} Kz`;

const atLeast = (next: number | null, current: number | null) =>
  next === null ? true : current === null ? false : next >= current;

/** A mesma regra do servidor: trocar de pacote nunca tira convidados, fotos ou impressos ao evento. */
function coverageProblem(next: Limits, current: Limits): string | null {
  if (!atLeast(next.maxGuests, current.maxGuests)) {
    return current.maxGuests === null ? 'O seu plano já tem convidados ilimitados' : 'Tem menos convidados do que o seu plano';
  }
  if (!atLeast(next.maxPhotos, current.maxPhotos)) return 'Tem menos fotos do que o seu plano';
  if (next.includedPrints < current.includedPrints) return 'Tem menos convites impressos do que o seu plano';
  return null;
}

export default function PlanoPage() {
  return (
    <Suspense fallback={null}>
      <PlanoContent />
    </Suspense>
  );
}

function PlanoContent() {
  const queryClient = useQueryClient();
  const { data: wedding } = useWedding();
  const { data: entitlements, isLoading } = useEntitlements();
  const { data: plans } = useQuery<Plan[]>({
    queryKey: ['plans'],
    queryFn: async () => (await api.get('/plans')).data,
  });
  const { data: custom } = useQuery<CustomPricing>({
    queryKey: ['custom-pricing'],
    queryFn: async () => (await api.get('/plans/custom')).data,
  });
  const printUnitPrice = custom?.printedInvitePriceKz ?? 1000;

  const [selected, setSelected] = useState<Choice | null>(null);
  const [method, setMethod] = useState<'GPO' | 'REF'>('GPO');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  // Depois do pagamento, o cliente volta aqui: retoma o acompanhamento do pagamento em curso
  useEffect(() => {
    try {
      setPendingId(sessionStorage.getItem(PENDING_KEY));
    } catch {
      setPendingId(null);
    }
  }, []);

  const { data: payment } = useQuery<Payment>({
    queryKey: ['payment', pendingId],
    enabled: !!pendingId,
    queryFn: async () => (await api.get(`/payments/${pendingId}`)).data,
    // Consulta a cada 4 segundos enquanto estiver pendente (o servidor confirma na Eterim)
    refetchInterval: (query) => (query.state.data?.status === 'PENDING' ? 4000 : false),
  });

  // Quando o pagamento é confirmado, atualiza o plano e deixa de seguir este pagamento
  useEffect(() => {
    if (payment?.status === 'PAID') {
      queryClient.invalidateQueries({ queryKey: ['entitlements'] });
      queryClient.invalidateQueries({ queryKey: ['wedding'] });
    }
  }, [payment?.status, queryClient]);

  const dismissPayment = () => {
    try {
      sessionStorage.removeItem(PENDING_KEY);
    } catch {
      // ignora
    }
    setPendingId(null);
  };

  const current: Limits | null = entitlements
    ? {
        priceKz: entitlements.plan.priceKz,
        maxGuests: entitlements.limits.maxGuests,
        maxPhotos: entitlements.limits.maxPhotos,
        includedPrints: entitlements.limits.includedPrints ?? 0,
      }
    : null;
  const currentCode = entitlements?.plan.code;

  const choose = (choice: Choice) => {
    setSelected(choice);
    setError(null);
    // O formulário de pagamento aparece no fim da página
    setTimeout(() => document.getElementById('checkout-title')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  };

  const startCheckout = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected || !wedding?.id) return;

    setError(null);
    setSubmitting(true);
    try {
      const { data } =
        selected.kind === 'plan'
          ? await api.post<Payment>('/payments/checkout', { weddingId: wedding.id, planCode: selected.plan.code, method, phone })
          : await api.post<Payment>('/payments/checkout/custom', {
              weddingId: wedding.id,
              guests: selected.guests,
              prints: selected.prints,
              method,
              phone,
            });

      try {
        sessionStorage.setItem(PENDING_KEY, data.id);
      } catch {
        // ignora
      }
      setPendingId(data.id);

      // A página de pagamento da Eterim acompanha o cliente até ao fim e devolve-o aqui
      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
        return;
      }
      setSelected(null);
    } catch (e) {
      setError(apiErrorMessage(e, 'Não foi possível iniciar o pagamento. Tente novamente.'));
    } finally {
      setSubmitting(false);
    }
  };

  const printsLeft = entitlements ? Math.max((entitlements.limits.includedPrints ?? 0) - (entitlements.usage.printsUsed ?? 0), 0) : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl">O meu plano</h1>
        <p className="mt-1 text-sm text-ink-soft sm:text-base">Pagamento único por evento. Se mudar de pacote, paga só a diferença.</p>
      </div>

      {pendingId && payment && <PaymentBanner payment={payment} onDismiss={dismissPayment} />}

      {isLoading || !plans || !current ? (
        <p className="text-sm text-ink-soft/80">A carregar...</p>
      ) : (
        <>
          {entitlements && (
            <section className="grid gap-4 rounded-[1.5rem] border border-hairline/70 bg-white p-4 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:grid-cols-[1.2fr_1fr_1fr] sm:p-5">
              <div className="min-w-0">
                <h2 className="text-sm font-medium text-ink-soft">Plano atual</h2>
                <p className="mt-1 break-words text-xl font-semibold text-ink sm:text-2xl">{entitlements.plan.name}</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-brand">
                  <Mail className="h-5 w-5" aria-hidden />
                </span>
                <p className="text-sm text-ink-soft">
                  <span className="block text-lg font-semibold text-ink">
                    {entitlements.limits.maxGuests === null
                      ? `${entitlements.usage.guests}`
                      : `${entitlements.usage.guests} de ${entitlements.limits.maxGuests}`}
                  </span>
                  {entitlements.limits.maxGuests === null ? 'convidados, sem limite' : 'convidados digitais'}
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-brand">
                  <Printer className="h-5 w-5" aria-hidden />
                </span>
                <p className="text-sm text-ink-soft">
                  <span className="block text-lg font-semibold text-ink">
                    {current.includedPrints > 0 ? `${printsLeft} de ${current.includedPrints}` : '0'}
                  </span>
                  {current.includedPrints > 0 ? 'convites impressos por usar' : 'convites impressos incluídos'}
                </p>
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {plans.map((plan) => {
              const isCurrent = plan.code === currentCode;
              const problem = plan.priceKz > current.priceKz ? coverageProblem(plan, current) : null;
              // Mais barato e sem nada que o plano atual não tenha: está incluído. Mais barato mas com algo
              // que falta (ex.: convidados ilimitados), não se troca: tiraria o que já foi pago.
              const isIncluded = plan.priceKz <= current.priceKz && coverageProblem(current, plan) === null;
              const isCheaperButDifferent = plan.priceKz <= current.priceKz && !isIncluded;
              const toPay = plan.priceKz - current.priceKz;

              return (
                <article
                  key={plan.code}
                  className={`relative flex min-w-0 flex-col overflow-hidden rounded-[1.75rem] border p-5 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] ${isCurrent ? 'border-blush-deep bg-gradient-to-b from-blush-soft to-white' : 'border-hairline/70 bg-white'}`}
                >
                  {plan.includedPrints > 0 && (
                    <span className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-blush px-3 py-1 text-xs font-medium text-brand">
                      <Printer className="h-3.5 w-3.5" aria-hidden /> Digital + papel
                    </span>
                  )}
                  <h3 className="break-words font-display text-2xl text-ink">{plan.name}</h3>
                  <p className="mt-3 font-display text-3xl text-brand sm:text-4xl">
                    {plan.priceKz === 0 ? 'Grátis' : formatKz(plan.priceKz)}
                  </p>
                  {plan.description && <p className="mt-2 text-sm text-ink-soft md:min-h-[2.5rem]">{plan.description}</p>}

                  <ul className="mt-4 flex-1 space-y-2 border-t border-hairline/70 pt-4 text-sm text-ink-soft">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  {isCurrent ? (
                    <p className="mt-5 rounded-full bg-blush px-3 py-2.5 text-center text-sm font-medium text-brand">Plano atual</p>
                  ) : isIncluded ? (
                    <p className="mt-5 px-3 py-2 text-center text-sm text-ink-soft/80">Já tem um plano superior</p>
                  ) : isCheaperButDifferent ? (
                    <p className="mt-5 px-3 py-2 text-center text-sm text-ink-soft/80">
                      Não combina com o seu pacote. Ajuste o pacote abaixo.
                    </p>
                  ) : problem ? (
                    <p className="mt-5 px-3 py-2 text-center text-sm text-ink-soft/80">{problem}</p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => choose({ kind: 'plan', plan, amountKz: toPay })}
                      className="mt-5 min-h-[44px] rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                    >
                      Pagar {formatKz(toPay)}
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          {custom?.enabled && (
            <CustomBuilder
              pricing={custom}
              current={current}
              guestsUsed={entitlements?.usage.guests ?? 0}
              onChoose={(guests, prints, amountKz) => choose({ kind: 'custom', guests, prints, amountKz })}
            />
          )}

          <section className="flex flex-col gap-4 rounded-[1.5rem] border border-hairline/70 bg-white p-4 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <h2 className="font-display text-xl text-ink sm:text-2xl">Convites impressos avulso</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Sem mudar de pacote: encomende convites em papel para os convidados que quiser, a {formatKz(printUnitPrice)}{' '}
                cada.
                {printsLeft > 0 && ` Tem ainda ${printsLeft} incluídos no seu pacote, sem custo.`}
              </p>
            </div>
            <Link
              href="/dashboard/convites-impressos"
              className="w-full shrink-0 rounded-full border border-brand px-5 py-2.5 text-center sm:w-auto text-sm font-semibold text-brand hover:bg-blush-soft"
            >
              Encomendar
            </Link>
          </section>
        </>
      )}

      {selected && (
        <section
          className="scroll-mb-28 rounded-[1.5rem] border border-brand/40 bg-white p-4 sm:p-5 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)]"
          aria-labelledby="checkout-title"
        >
          <h2 id="checkout-title" className="break-words font-display text-xl text-ink sm:text-2xl">
            {selected.kind === 'plan'
              ? `Plano ${selected.plan.name}`
              : `Pacote personalizado: ${selected.guests} convidados e ${selected.prints} impressos`}
            : {formatKz(selected.amountKz)}
          </h2>
          <form onSubmit={startCheckout} className="mt-4 space-y-5">
            <fieldset>
              <legend className="text-sm font-medium text-ink-soft">Como quer pagar?</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {[
                  { value: 'GPO', title: 'Multicaixa Express', text: 'Recebe um pedido de pagamento no telemóvel e confirma com o PIN.' },
                  { value: 'REF', title: 'Referência Multicaixa', text: 'Recebe uma entidade e uma referência para pagar na app do banco ou no ATM.' },
                ].map((option) => (
                  <label
                    key={option.value}
                    className={`cursor-pointer rounded-2xl border p-4 text-sm ${
                      method === option.value ? 'border-brand/40 bg-blush-soft' : 'border-hairline/70'
                    }`}
                  >
                    <input
                      type="radio"
                      name="method"
                      value={option.value}
                      checked={method === option.value}
                      onChange={() => setMethod(option.value as 'GPO' | 'REF')}
                      className="mr-2 accent-[#A83A5A]"
                    />
                    <span className="font-medium text-ink">{option.title}</span>
                    <span className="mt-1 block text-ink-soft">{option.text}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="phone" className="text-sm font-medium text-ink-soft">
                Telemóvel de quem paga
              </label>
              <input
                id="phone"
                inputMode="numeric"
                autoComplete="tel-national"
                pattern="\d{9}"
                maxLength={9}
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="923456789"
                className="mt-1 h-11 w-full rounded-xl sm:h-10 sm:max-w-xs border border-hairline/70 px-3 text-sm focus:border-brand/40 focus:outline-none focus:ring-4 focus:ring-blush"
              />
              <p className="mt-1 text-xs text-ink-soft/80">9 dígitos. Para Multicaixa Express tem de ser um número com a app ativa.</p>
            </div>

            {error && (
              <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="submit"
                disabled={submitting || phone.length !== 9}
                className="inline-flex items-center justify-center rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white sm:py-2.5 hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
                Continuar para o pagamento
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-full border border-hairline/70 px-5 py-3 text-sm font-medium text-ink-soft hover:bg-blush-soft sm:py-2.5"
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}

/** Monte o seu pacote: convidados digitais e convites impressos, com o preço a atualizar. */
function CustomBuilder({
  pricing,
  current,
  guestsUsed,
  onChoose,
}: {
  pricing: CustomPricing;
  current: Limits;
  guestsUsed: number;
  onChoose: (guests: number, prints: number, amountKz: number) => void;
}) {
  // Nunca menos do que o evento já tem ou já usa
  const minGuests = Math.min(
    Math.max(pricing.minGuests, current.maxGuests ?? 0, guestsUsed),
    pricing.maxGuests,
  );
  const minPrints = Math.min(current.includedPrints, pricing.maxPrints);
  const [guests, setGuests] = useState(() => Math.max(minGuests, 100));
  const [prints, setPrints] = useState(() => Math.max(minPrints, 100));

  useEffect(() => {
    setGuests((g) => Math.min(Math.max(g, minGuests), pricing.maxGuests));
    setPrints((p) => Math.min(Math.max(p, minPrints), pricing.maxPrints));
  }, [minGuests, minPrints, pricing.maxGuests, pricing.maxPrints]);

  const price = pricing.baseKz + guests * pricing.guestPriceKz + prints * pricing.printPriceKz;
  const toPay = price - current.priceKz;

  const problem = useMemo(() => {
    if (current.maxGuests === null) {
      return 'O seu plano já tem convidados ilimitados. Para ter convites em papel, encomende-os avulso abaixo.';
    }
    if (toPay < 100) return 'Este pacote não custa mais do que o seu plano atual: aumente as quantidades.';
    return null;
  }, [current.maxGuests, toPay]);

  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(Number.isFinite(value) ? value : min, min), max);

  return (
    <section className={`${softHeroClass} p-5 sm:p-8`} aria-labelledby="custom-title">
      <Petal className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rotate-12 text-blush-deep/50" />
      <Petal className="pointer-events-none absolute -bottom-16 right-24 h-36 w-36 -rotate-45 text-blush-deep/30" />

      <div className="relative grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-brand">À sua medida</p>
          <h2 id="custom-title" className="mt-2 font-display text-2xl text-ink sm:text-3xl">
            Monte o seu pacote
          </h2>
          <p className="mt-2 max-w-xl text-sm text-ink-soft">
            Escolha quantos convidados recebem o convite digital e quantos recebem também um convite impresso, com o nome,
            o QR code e o código de entrada.
          </p>

          <div className="mt-6 space-y-6">
            <Quantity
              id="custom-guests"
              icon={<Mail className="h-5 w-5" aria-hidden />}
              label="Convidados digitais"
              hint={`${formatKz(pricing.guestPriceKz)} por convidado`}
              value={guests}
              min={minGuests}
              max={pricing.maxGuests}
              step={10}
              onChange={(v) => setGuests(clamp(v, minGuests, pricing.maxGuests))}
            />
            <Quantity
              id="custom-prints"
              icon={<Printer className="h-5 w-5" aria-hidden />}
              label="Convites impressos"
              hint={`${formatKz(pricing.printPriceKz)} por convite`}
              value={prints}
              min={minPrints}
              max={pricing.maxPrints}
              step={10}
              onChange={(v) => setPrints(clamp(v, minPrints, pricing.maxPrints))}
            />
            {prints > guests && (
              <p className="text-xs text-ink-soft">Tem mais convites impressos do que convidados: os extra ficam para quem quiser.</p>
            )}
          </div>
        </div>

        <div className="min-w-0 self-start rounded-[1.5rem] border border-blush-deep/60 bg-white/85 p-4 backdrop-blur-sm sm:p-5">
          <dl className="space-y-2 text-sm text-ink-soft">
            <div className="flex justify-between gap-4">
              <dt>Base</dt>
              <dd className="text-ink">{formatKz(pricing.baseKz)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>{guests} convidados digitais</dt>
              <dd className="text-ink">{formatKz(guests * pricing.guestPriceKz)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>{prints} convites impressos</dt>
              <dd className="text-ink">{formatKz(prints * pricing.printPriceKz)}</dd>
            </div>
            {current.priceKz > 0 && (
              <div className="flex justify-between gap-4">
                <dt>Já pago no plano atual</dt>
                <dd className="text-ink">-{formatKz(current.priceKz)}</dd>
              </div>
            )}
          </dl>
          <p className="mt-4 border-t border-hairline/70 pt-4 text-sm text-ink-soft">A pagar</p>
          <p className="font-display text-3xl text-brand sm:text-4xl">{formatKz(Math.max(toPay, 0))}</p>
          {problem ? (
            <p className="mt-4 text-sm text-ink-soft">{problem}</p>
          ) : (
            <button
              type="button"
              onClick={() => onChoose(guests, prints, toPay)}
              className="mt-4 w-full rounded-full bg-brand px-4 py-3 text-sm font-semibold text-white hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blush"
            >
              Escolher este pacote
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function Quantity({
  id,
  icon,
  label,
  hint,
  value,
  min,
  max,
  step,
  onChange,
}: {
  id: string;
  icon: React.ReactNode;
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  // O número escreve-se livremente e só é acertado ao sair do campo (ou com Enter)
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const commit = () => onChange(Number.parseInt(draft, 10));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor={id} className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-sm">{icon}</span>
          <span>
            <span className="block font-medium text-ink">{label}</span>
            <span className="block text-xs text-ink-soft">{hint}</span>
          </span>
        </label>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), commit())}
          className="h-11 w-full rounded-xl border sm:w-28 border-hairline/70 bg-white px-3 text-right text-lg font-semibold text-ink focus:border-brand/40 focus:outline-none focus:ring-4 focus:ring-blush"
        />
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number.parseInt(e.target.value, 10))}
        className="mt-3 h-8 w-full accent-[#A83A5A]"
      />
    </div>
  );
}

function PaymentBanner({ payment, onDismiss }: { payment: Payment; onDismiss: () => void }) {
  const base = 'rounded-[1.5rem] border px-4 py-4 text-sm sm:px-5';

  if (payment.status === 'PENDING') {
    return (
      <div className={`${base} border-amber-300 bg-amber-50 text-amber-900`} role="status">
        <p className="flex items-start gap-2 font-medium">
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" aria-hidden />
          A aguardar a confirmação do pagamento de {formatKz(payment.amountKz)}
        </p>
        {payment.method === 'GPO' ? (
          <p className="mt-1">Confirme o pedido na app Multicaixa Express. Tem cerca de 1 minuto.</p>
        ) : payment.referenceNumber ? (
          <p className="mt-1">
            Entidade <strong>{payment.referenceEntity}</strong>, referência <strong>{payment.referenceNumber}</strong>. O plano
            é ativado assim que o pagamento for confirmado.
          </p>
        ) : (
          <p className="mt-1">O plano é ativado assim que o pagamento for confirmado.</p>
        )}
      </div>
    );
  }

  if (payment.status === 'PAID') {
    return (
      <div className={`${base} flex items-start justify-between gap-4 border-blush-deep/60 bg-gradient-to-r from-blush to-blush-soft text-ink`} role="status">
        <p className="font-medium">Pagamento confirmado. O seu plano já está ativo.</p>
        <button type="button" onClick={onDismiss} className="-my-2 shrink-0 px-1 py-2 font-medium underline">Fechar</button>
      </div>
    );
  }

  const text =
    payment.status === 'EXPIRED'
      ? 'O prazo do pagamento terminou sem confirmação.'
      : payment.status === 'CANCELLED'
        ? 'O pagamento foi cancelado.'
        : 'O pagamento não foi aceite.';

  return (
    <div className={`${base} flex items-start justify-between gap-4 border-red-300 bg-red-50 text-red-900`} role="alert">
      <p>
        <span className="font-medium">{text}</span> Pode tentar novamente abaixo.
      </p>
      <button type="button" onClick={onDismiss} className="-my-2 shrink-0 px-1 py-2 font-medium underline">Fechar</button>
    </div>
  );
}
