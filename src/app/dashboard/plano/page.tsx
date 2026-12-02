'use client';

import { Suspense, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { useEntitlements } from '@/hooks/use-entitlements';
import { useWedding } from '@/hooks/use-wedding';

interface Plan {
  code: string;
  name: string;
  description: string | null;
  priceKz: number;
  maxGuests: number | null;
  features: string[];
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

const PENDING_KEY = 'tc_pending_payment';

const formatKz = (value: number) => `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} Kz`;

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

  const [selected, setSelected] = useState<Plan | null>(null);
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

  const currentPrice = entitlements?.plan.priceKz ?? 0;
  const currentCode = entitlements?.plan.code;

  const startCheckout = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected || !wedding?.id) return;

    setError(null);
    setSubmitting(true);
    try {
      const { data } = await api.post<Payment>('/payments/checkout', {
        weddingId: wedding.id,
        planCode: selected.code,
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">O meu plano</h1>
        <p className="mt-1 text-gray-600">Pagamento único por evento. Se mudar de plano, paga só a diferença.</p>
      </div>

      {pendingId && payment && <PaymentBanner payment={payment} onDismiss={dismissPayment} />}

      {isLoading || !plans ? (
        <p className="text-sm text-gray-500">A carregar...</p>
      ) : (
        <>
          {entitlements && (
            <section className="rounded-lg border border-gray-200 bg-white p-5">
              <h2 className="text-sm font-medium text-gray-600">Plano atual</h2>
              <p className="mt-1 text-2xl font-semibold text-gray-900">{entitlements.plan.name}</p>
              <p className="mt-2 text-sm text-gray-600">
                {entitlements.limits.maxGuests === null
                  ? `${entitlements.usage.guests} convidados, sem limite.`
                  : `${entitlements.usage.guests} de ${entitlements.limits.maxGuests} convidados utilizados.`}
              </p>
            </section>
          )}

          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((plan) => {
              const isCurrent = plan.code === currentCode;
              const isIncluded = plan.priceKz <= currentPrice;
              const toPay = plan.priceKz - currentPrice;

              return (
                <article
                  key={plan.code}
                  className={`flex flex-col rounded-lg border bg-white p-5 ${isCurrent ? 'border-brand' : 'border-gray-200'}`}
                >
                  <h3 className="text-lg font-semibold text-gray-900">{plan.name}</h3>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-gray-900">
                    {plan.priceKz === 0 ? 'Grátis' : formatKz(plan.priceKz)}
                  </p>
                  {plan.description && <p className="mt-2 min-h-[2.5rem] text-sm text-gray-600">{plan.description}</p>}

                  <ul className="mt-4 flex-1 space-y-2 border-t border-gray-100 pt-4 text-sm text-gray-700">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  {isCurrent ? (
                    <p className="mt-5 rounded-md bg-sand px-3 py-2 text-center text-sm font-medium text-brand">Plano atual</p>
                  ) : isIncluded ? (
                    <p className="mt-5 px-3 py-2 text-center text-sm text-gray-500">Já tem um plano superior</p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(plan);
                        setError(null);
                      }}
                      className="mt-5 rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                    >
                      Pagar {formatKz(toPay)}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}

      {selected && (
        <section
          className="rounded-lg border border-brand bg-white p-5"
          aria-labelledby="checkout-title"
        >
          <h2 id="checkout-title" className="text-lg font-semibold text-gray-900">
            Plano {selected.name}: {formatKz(selected.priceKz - currentPrice)}
          </h2>
          <form onSubmit={startCheckout} className="mt-4 space-y-5">
            <fieldset>
              <legend className="text-sm font-medium text-gray-700">Como quer pagar?</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {[
                  { value: 'GPO', title: 'Multicaixa Express', text: 'Recebe um pedido de pagamento no telemóvel e confirma com o PIN.' },
                  { value: 'REF', title: 'Referência Multicaixa', text: 'Recebe uma entidade e uma referência para pagar na app do banco ou no ATM.' },
                ].map((option) => (
                  <label
                    key={option.value}
                    className={`cursor-pointer rounded-md border p-3 text-sm ${
                      method === option.value ? 'border-brand bg-sand' : 'border-gray-200'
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
                    <span className="font-medium text-gray-900">{option.title}</span>
                    <span className="mt-1 block text-gray-600">{option.text}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="phone" className="text-sm font-medium text-gray-700">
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
                className="mt-1 h-10 w-full max-w-xs rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              />
              <p className="mt-1 text-xs text-gray-500">9 dígitos. Para Multicaixa Express tem de ser um número com a app ativa.</p>
            </div>

            {error && (
              <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={submitting || phone.length !== 9}
                className="inline-flex items-center rounded-md bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
                Continuar para o pagamento
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-md border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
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

function PaymentBanner({ payment, onDismiss }: { payment: Payment; onDismiss: () => void }) {
  const base = 'rounded-lg border p-4 text-sm';

  if (payment.status === 'PENDING') {
    return (
      <div className={`${base} border-amber-300 bg-amber-50 text-amber-900`} role="status">
        <p className="flex items-center gap-2 font-medium">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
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
      <div className={`${base} flex items-start justify-between gap-4 border-green-300 bg-green-50 text-green-900`} role="status">
        <p className="font-medium">Pagamento confirmado. O seu plano já está ativo.</p>
        <button type="button" onClick={onDismiss} className="font-medium underline">Fechar</button>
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
      <button type="button" onClick={onDismiss} className="font-medium underline">Fechar</button>
    </div>
  );
}
