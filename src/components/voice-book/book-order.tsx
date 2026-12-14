'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BookOpen, Loader2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { printOrdersApi } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';

type Method = 'GPO' | 'REF';
type OrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'IN_PRODUCTION' | 'READY' | 'DELIVERED' | 'CANCELLED';

interface Payment {
  id: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'EXPIRED';
  method: Method;
  amountKz: number;
  paymentUrl: string | null;
  referenceEntity: string | null;
  referenceNumber: string | null;
}

interface BookOrder {
  id: string;
  status: OrderStatus;
  quantity: number;
  totalKz: number;
  deliveryMethod: 'DELIVERY' | 'PICKUP';
  adminNote: string | null;
  createdAt: string;
}

const PENDING_KEY = 'tc_pending_voicebook_payment';

const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'À espera de pagamento',
  PAID: 'Paga, na fila da gráfica',
  IN_PRODUCTION: 'Em produção',
  READY: 'Pronta',
  DELIVERED: 'Entregue',
  CANCELLED: 'Cancelada',
};

const formatKz = (value: number) => `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} Kz`;

const input =
  'mt-1 h-11 w-full rounded-xl border border-hairline/80 bg-white px-3 text-base focus:border-brand/40 focus:outline-none focus:ring-4 focus:ring-blush sm:h-10 sm:text-sm';

/** Encomendar o livro impresso e acompanhar as encomendas. */
export function BookOrder({ weddingId, pages }: { weddingId: string; pages: number }) {
  const queryClient = useQueryClient();
  const { data: pricing } = useQuery({ queryKey: ['print-pricing'], queryFn: async () => (await printOrdersApi.pricing()).data });
  const { data: orders = [] } = useQuery<BookOrder[]>({
    queryKey: ['voice-book-orders', weddingId],
    queryFn: async () => (await printOrdersApi.list(weddingId, 'VOICE_BOOK')).data,
  });

  const price = pricing?.voiceBookPriceKz ?? 0;
  const [copies, setCopies] = useState(1);
  const [delivery, setDelivery] = useState<'DELIVERY' | 'PICKUP'>('PICKUP');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);
  const [paying, setPaying] = useState<BookOrder | null>(null);

  // Pagamento em curso (sobrevive ao regresso da página de pagamento)
  const [pendingId, setPendingId] = useState<string | null>(null);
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
    refetchInterval: (query) => (query.state.data?.status === 'PENDING' ? 4000 : false),
  });
  useEffect(() => {
    if (payment && payment.status !== 'PENDING') queryClient.invalidateQueries({ queryKey: ['voice-book-orders'] });
  }, [payment?.status, queryClient]); // eslint-disable-line react-hooks/exhaustive-deps

  const track = (data: Payment) => {
    try {
      sessionStorage.setItem(PENDING_KEY, data.id);
    } catch {
      /* ignora */
    }
    setPendingId(data.id);
    if (data.paymentUrl) window.location.href = data.paymentUrl;
  };
  const dismiss = () => {
    try {
      sessionStorage.removeItem(PENDING_KEY);
    } catch {
      /* ignora */
    }
    setPendingId(null);
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setCreating(true);
    try {
      const { data } = await printOrdersApi.createVoiceBook({
        weddingId,
        copies,
        deliveryMethod: delivery,
        recipientName: recipientName.trim(),
        recipientPhone,
        deliveryAddress: delivery === 'DELIVERY' ? address.trim() : undefined,
        notes: notes.trim() || undefined,
      });
      queryClient.invalidateQueries({ queryKey: ['voice-book-orders'] });
      setPaying(data);
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível criar a encomenda.'));
    } finally {
      setCreating(false);
    }
  };

  return (
    <section
      aria-labelledby="book-order-title"
      className="rounded-[1.5rem] border border-hairline/70 bg-white p-4 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-6"
    >
      <h2 id="book-order-title" className="flex items-center gap-2 font-display text-2xl">
        <BookOpen className="h-6 w-6 text-brand" aria-hidden /> Livro impresso
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        Formato A5, uma página por mensagem com a foto, o texto e um código para ouvir a voz original. Entram as {pages}{' '}
        {pages === 1 ? 'mensagem marcada' : 'mensagens marcadas'} no momento da impressão.
      </p>

      {payment && (
        <div
          role="status"
          className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${
            payment.status === 'PAID'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : payment.status === 'PENDING'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {payment.status === 'PENDING' ? (
            payment.method === 'GPO' ? (
              `A aguardar a confirmação de ${formatKz(payment.amountKz)} na app Multicaixa Express.`
            ) : (
              <>
                Pague {formatKz(payment.amountKz)} com a entidade <strong>{payment.referenceEntity}</strong> e a referência{' '}
                <strong>{payment.referenceNumber}</strong>.
              </>
            )
          ) : payment.status === 'PAID' ? (
            'Pagamento confirmado. O livro segue para a gráfica.'
          ) : (
            'O pagamento não foi concluído. A encomenda continua guardada e pode pagá-la abaixo.'
          )}
          {payment.status !== 'PENDING' && (
            <button onClick={dismiss} className="ml-2 font-medium underline underline-offset-2">
              Fechar
            </button>
          )}
        </div>
      )}

      {orders.length > 0 && (
        <ul className="mt-4 divide-y divide-hairline/70 rounded-2xl border border-hairline/70">
          {orders.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <span>
                {o.quantity} {o.quantity === 1 ? 'exemplar' : 'exemplares'} · {formatKz(o.totalKz)}
                <span className="block text-xs text-ink-soft">
                  {STATUS_LABEL[o.status]}
                  {o.adminNote ? ` · ${o.adminNote}` : ''}
                </span>
              </span>
              {o.status === 'PENDING_PAYMENT' && (
                <Button size="sm" onClick={() => setPaying(o)}>
                  Pagar
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={create} className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="copies" className="text-sm font-medium">
            Exemplares
          </label>
          <input id="copies" type="number" min={1} max={20} value={copies} onChange={(e) => setCopies(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} className={input} />
          <p className="mt-1 text-xs text-ink-soft">
            {formatKz(price)} cada · total <strong>{formatKz(price * copies)}</strong>
          </p>
        </div>
        <fieldset>
          <legend className="text-sm font-medium">Entrega</legend>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {(['PICKUP', 'DELIVERY'] as const).map((m) => (
              <label
                key={m}
                className={`flex h-11 cursor-pointer items-center justify-center rounded-xl border text-sm focus-within:ring-2 focus-within:ring-brand sm:h-10 ${
                  delivery === m ? 'border-brand bg-brand/5 font-medium text-brand' : 'border-hairline'
                }`}
              >
                <input type="radio" name="delivery" className="sr-only" checked={delivery === m} onChange={() => setDelivery(m)} />
                {m === 'PICKUP' ? 'Levantar' : 'Entregar'}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="recipientName" className="text-sm font-medium">
            Quem recebe
          </label>
          <input id="recipientName" required maxLength={120} value={recipientName} onChange={(e) => setRecipientName(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="recipientPhone" className="text-sm font-medium">
            Telefone de contacto
          </label>
          <input
            id="recipientPhone"
            required
            inputMode="tel"
            value={recipientPhone}
            onChange={(e) => setRecipientPhone(e.target.value.replace(/[^\d+]/g, ''))}
            placeholder="923456789"
            className={input}
          />
        </div>
        {delivery === 'DELIVERY' && (
          <div className="sm:col-span-2">
            <label htmlFor="address" className="text-sm font-medium">
              Morada de entrega
            </label>
            <input id="address" required maxLength={300} value={address} onChange={(e) => setAddress(e.target.value)} className={input} />
          </div>
        )}
        <div className="sm:col-span-2">
          <label htmlFor="notes" className="text-sm font-medium">
            Notas <span className="font-normal text-ink-soft">(opcional)</span>
          </label>
          <input id="notes" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} className={input} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={creating || pages === 0 || !price} className="w-full sm:w-auto">
            {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Encomendar por {formatKz(price * copies)}
          </Button>
          {pages === 0 && <p className="mt-2 text-xs text-ink-soft">Precisa de pelo menos uma mensagem marcada para o livro.</p>}
        </div>
      </form>

      <PayDialog order={paying} onClose={() => setPaying(null)} onStarted={track} />
    </section>
  );
}

function PayDialog({ order, onClose, onStarted }: { order: BookOrder | null; onClose: () => void; onStarted: (p: Payment) => void }) {
  const [method, setMethod] = useState<Method>('GPO');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pay = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!order) return;
    setBusy(true);
    setError(null);
    try {
      const { data } = await printOrdersApi.checkout(order.id, { method, phone });
      onClose();
      onStarted(data);
    } catch (e) {
      setError(apiErrorMessage(e, 'Não foi possível iniciar o pagamento.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={!!order} onOpenChange={(open) => !open && onClose()}>
      {order && (
        <DialogContent title={`Pagar ${formatKz(order.totalKz)}`} description={`Livro de vozes, ${order.quantity} ${order.quantity === 1 ? 'exemplar' : 'exemplares'}`}>
          <form onSubmit={pay} className="space-y-4">
            <div className="grid gap-2">
              {[
                { value: 'GPO' as const, title: 'Multicaixa Express', text: 'Confirma no telemóvel com o PIN.' },
                { value: 'REF' as const, title: 'Referência Multicaixa', text: 'Paga na app do banco ou no ATM.' },
              ].map((o) => (
                <label
                  key={o.value}
                  className={`cursor-pointer rounded-2xl border px-4 py-3 text-sm focus-within:ring-2 focus-within:ring-brand ${
                    method === o.value ? 'border-brand bg-brand/5' : 'border-hairline'
                  }`}
                >
                  <input type="radio" name="book-pay" className="sr-only" checked={method === o.value} onChange={() => setMethod(o.value)} />
                  <span className="block font-medium">{o.title}</span>
                  <span className="block text-ink-soft">{o.text}</span>
                </label>
              ))}
            </div>
            <div>
              <label htmlFor="payPhone" className="text-sm font-medium">
                Telemóvel de quem paga
              </label>
              <input
                id="payPhone"
                inputMode="numeric"
                maxLength={9}
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="923456789"
                className={input}
              />
            </div>
            {error && (
              <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy || phone.length !== 9}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Continuar para o pagamento
            </Button>
          </form>
        </DialogContent>
      )}
    </Dialog>
  );
}
