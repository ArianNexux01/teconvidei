'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api, apiErrorMessage } from '@/lib/api';

const formatKz = (value: number) => `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} Kz`;

const OUTCOMES = [
  { outcome: 'paid', label: 'Simular pagamento aceite', style: 'bg-sage text-white hover:opacity-90' },
  { outcome: 'failed', label: 'Simular pagamento recusado', style: 'border border-gray-300 text-gray-800 hover:bg-gray-50' },
  { outcome: 'cancelled', label: 'Simular cancelamento pelo cliente', style: 'border border-gray-300 text-gray-800 hover:bg-gray-50' },
  { outcome: 'expired', label: 'Simular prazo expirado', style: 'border border-gray-300 text-gray-800 hover:bg-gray-50' },
] as const;

/**
 * Página de pagamento usada apenas em desenvolvimento (PAYMENTS_SIMULATE=true no backend).
 * Faz o papel da página da Eterim: o resultado é forçado pelo botão escolhido.
 */
export default function SimulatedCheckoutPage() {
  const { id } = useParams<{ id: string }>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: payment, isLoading, error: loadError } = useQuery({
    queryKey: ['simulated-payment', id],
    queryFn: async () => (await api.get(`/payments/${id}`)).data,
    retry: false,
  });

  // Volta para onde o pagamento começou: o plano ou os convites impressos
  const returnPath = payment?.kind === 'print_order' ? '/dashboard/convites-impressos' : '/dashboard/plano';

  const simulate = async (outcome: string) => {
    setBusy(true);
    setError(null);
    try {
      await api.post(`/payments/${id}/simulate/${outcome}`);
      window.location.href = `${returnPath}?pagamento=${outcome === 'paid' ? 'sucesso' : 'falhou'}`;
    } catch (e) {
      setError(apiErrorMessage(e, 'Não foi possível simular o pagamento.'));
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper p-4">
      <div className="w-full max-w-md rounded-lg border border-hairline bg-white p-6">
        <p className="rounded bg-amber-100 px-2 py-1 text-center text-xs font-medium text-amber-900">
          Ambiente de testes: nenhum dinheiro é movimentado
        </p>

        {isLoading ? (
          <p className="mt-6 text-center text-sm text-gray-500">A carregar...</p>
        ) : loadError || !payment ? (
          <p role="alert" className="mt-6 text-center text-sm text-red-700">
            {apiErrorMessage(loadError, 'Pagamento não encontrado.')}
          </p>
        ) : !payment.simulated ? (
          <p className="mt-6 text-center text-sm text-gray-700">Este pagamento não é simulado.</p>
        ) : (
          <>
            <h1 className="mt-5 font-display text-2xl text-ink">Pagamento de teste</h1>
            <p className="mt-1 text-3xl font-semibold text-ink">{formatKz(payment.amountKz)}</p>
            <p className="mt-1 text-sm text-ink-soft">
              {payment.method === 'GPO' ? 'Multicaixa Express' : 'Referência Multicaixa'} · estado atual: {payment.status}
            </p>

            <div className="mt-6 space-y-2">
              {OUTCOMES.map((item) => (
                <button
                  key={item.outcome}
                  type="button"
                  disabled={busy || payment.status !== 'PENDING'}
                  onClick={() => simulate(item.outcome)}
                  className={`w-full rounded-md px-4 py-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${item.style}`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {payment.status !== 'PENDING' && (
              <a href={returnPath} className="mt-4 block text-center text-sm font-medium text-brand underline">
                Voltar
              </a>
            )}
            {error && (
              <p role="alert" className="mt-4 text-sm text-red-700">
                {error}
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
