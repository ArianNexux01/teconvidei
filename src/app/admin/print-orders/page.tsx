'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, apiErrorMessage } from '@/lib/api';

type OrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'IN_PRODUCTION' | 'READY' | 'DELIVERED' | 'CANCELLED';

interface AdminPrintOrder {
  id: string;
  kind: 'INVITATIONS' | 'VOICE_BOOK';
  status: OrderStatus;
  quantity: number;
  creditsUsed: number;
  totalKz: number;
  template: string;
  deliveryMethod: 'DELIVERY' | 'PICKUP';
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string | null;
  notes: string | null;
  adminNote: string | null;
  paidAt: string | null;
  createdAt: string;
  wedding: { id: string; coupleName1: string; coupleName2: string; weddingDate: string | null };
  user: { name: string | null; email: string | null; phone: string | null };
}

const formatKz = (value: number) => `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} Kz`;
const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Por pagar',
  PAID: 'Paga',
  IN_PRODUCTION: 'Em produção',
  READY: 'Pronta',
  DELIVERED: 'Entregue',
  CANCELLED: 'Cancelada',
};

const STATUS_STYLE: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'bg-amber-50 text-amber-800',
  PAID: 'bg-sky-50 text-sky-800',
  IN_PRODUCTION: 'bg-indigo-50 text-indigo-800',
  READY: 'bg-emerald-50 text-emerald-800',
  DELIVERED: 'bg-gray-100 text-gray-700',
  CANCELLED: 'bg-gray-50 text-gray-500',
};

/** O mesmo que o backend permite (ADMIN_TRANSITIONS). */
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ['CANCELLED'],
  PAID: ['IN_PRODUCTION', 'READY', 'CANCELLED'],
  IN_PRODUCTION: ['READY', 'CANCELLED'],
  READY: ['DELIVERED', 'IN_PRODUCTION', 'CANCELLED'],
  DELIVERED: ['READY'],
  CANCELLED: [],
};

const TABS: { value: OrderStatus | ''; label: string }[] = [
  { value: 'PAID', label: 'Para produzir' },
  { value: 'IN_PRODUCTION', label: 'Em produção' },
  { value: 'READY', label: 'Prontas' },
  { value: 'DELIVERED', label: 'Entregues' },
  { value: 'PENDING_PAYMENT', label: 'Por pagar' },
  { value: '', label: 'Todas' },
];

export default function AdminPrintOrdersPage() {
  const [tab, setTab] = useState<OrderStatus | ''>('PAID');

  const { data: orders, isLoading, error } = useQuery<AdminPrintOrder[]>({
    queryKey: ['admin-print-orders', tab],
    queryFn: async () => (await api.get('/admin/print-orders', { params: tab ? { status: tab } : {} })).data,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Convites impressos</h1>
        <p className="mt-1 text-gray-600">Encomendas dos clientes, da gráfica até à entrega</p>
      </div>

      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" role="tablist">
        {TABS.map((item) => (
          <button
            key={item.label}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => setTab(item.value)}
            className={`shrink-0 whitespace-nowrap rounded-full px-3 py-2 text-sm sm:py-1.5 ${
              tab === item.value ? 'bg-gray-900 text-white' : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-sm text-gray-500">A carregar...</p>
      ) : error ? (
        <p role="alert" className="text-sm text-red-700">
          {apiErrorMessage(error, 'Não foi possível carregar as encomendas.')}
        </p>
      ) : !orders?.length ? (
        <p className="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
          Nenhuma encomenda neste estado.
        </p>
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <OrderRow key={order.id} order={order} />
          ))}
        </ul>
      )}
    </div>
  );
}

function OrderRow({ order }: { order: AdminPrintOrder }) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState(order.adminNote ?? '');
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  // Eventos que não são casamentos (ex.: aniversário) só têm um nome
  const eventName = [order.wedding.coupleName1, order.wedding.coupleName2].filter((n) => n?.trim()).join(' & ');
  const printable = order.status !== 'PENDING_PAYMENT' && order.status !== 'CANCELLED';

  const update = async (status: OrderStatus) => {
    if (
      status === 'CANCELLED' &&
      !window.confirm(
        order.status === 'PENDING_PAYMENT'
          ? 'Cancelar esta encomenda por pagar?'
          : 'Esta encomenda já foi paga. O reembolso é tratado à parte. Cancelar mesmo assim?',
      )
    ) {
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/admin/print-orders/${order.id}/status`, { status, adminNote: note || undefined });
      toast.success(`Encomenda marcada como ${STATUS_LABEL[status].toLowerCase()}.`);
      queryClient.invalidateQueries({ queryKey: ['admin-print-orders'] });
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível atualizar a encomenda.'));
    } finally {
      setSaving(false);
    }
  };

  const download = async () => {
    setDownloading(true);
    try {
      // Gera um PDF por convidado no servidor: pode demorar com muitos convites
      const { data } = await api.get(`/admin/print-orders/${order.id}/pdf`, { responseType: 'blob', timeout: 10 * 60_000 });
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${order.kind === 'VOICE_BOOK' ? 'livro-de-vozes' : 'convites'}-${eventName.replace(/[^\p{L}\d]+/gu, '-')}-${order.id.slice(-6)}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível gerar o PDF.'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <li className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 break-words">
          <p className="font-semibold text-gray-900">
            {eventName}
            {order.wedding.weddingDate && (
              <span className="font-normal text-gray-500"> · evento a {formatDate(order.wedding.weddingDate)}</span>
            )}
          </p>
          <p className="mt-1 text-sm text-gray-700">
            {order.kind === 'VOICE_BOOK' ? (
              <>
                <span className="mr-1 rounded bg-rose-50 px-1.5 py-0.5 text-xs font-medium text-rose-800">Livro de vozes</span>
                {order.quantity} {order.quantity === 1 ? 'exemplar' : 'exemplares'} (A5) · {formatKz(order.totalKz)}
              </>
            ) : (
              <>
                {order.quantity} convites · {formatKz(order.totalKz)}
                {order.creditsUsed > 0 && ` (${order.creditsUsed} do pacote)`} · modelo {order.template}
              </>
            )}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Pedida a {formatDate(order.createdAt)}
            {order.paidAt && `, paga a ${formatDate(order.paidAt)}`} · cliente{' '}
            {order.user.name || order.user.email || (order.user.phone && `+${order.user.phone}`)}
          </p>
        </div>
        <span className={`self-start rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[order.status]}`}>
          {STATUS_LABEL[order.status]}
        </span>
      </div>

      <dl className="mt-4 grid gap-3 rounded-md bg-gray-50 p-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-gray-500">{order.deliveryMethod === 'DELIVERY' ? 'Entregar a' : 'Levanta'}</dt>
          <dd className="break-words text-gray-900">
            {order.recipientName}, {order.recipientPhone}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-gray-500">{order.deliveryMethod === 'DELIVERY' ? 'Morada' : 'Forma'}</dt>
          <dd className="break-words text-gray-900">{order.deliveryMethod === 'DELIVERY' ? order.deliveryAddress : 'Levantamento'}</dd>
        </div>
        {order.notes && (
          <div className="sm:col-span-3">
            <dt className="text-xs text-gray-500">Notas do cliente</dt>
            <dd className="whitespace-pre-line break-words text-gray-900">{order.notes}</dd>
          </div>
        )}
      </dl>

      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end">
        <label className="flex-1 text-sm">
          <span className="text-gray-700">Nota para o cliente</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ex.: entrega prevista para sexta-feira"
            className="mt-1 h-10 w-full rounded-md sm:h-9 border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {printable && (
            <button
              type="button"
              onClick={download}
              disabled={downloading}
              className="inline-flex h-10 items-center whitespace-nowrap rounded-md border border-gray-300 px-3 sm:h-9 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
            >
              {downloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              {downloading ? 'A gerar PDF...' : 'PDF para impressão'}
            </button>
          )}
          {note !== (order.adminNote ?? '') && (
            <button
              type="button"
              disabled={saving}
              onClick={() => update(order.status)}
              className="h-10 whitespace-nowrap rounded-md border border-gray-300 px-3 text-sm font-medium text-gray-800 sm:h-9 hover:bg-gray-50"
            >
              Guardar nota
            </button>
          )}
          {NEXT[order.status].map((status) => (
            <button
              key={status}
              type="button"
              disabled={saving}
              onClick={() => update(status)}
              className={`h-10 whitespace-nowrap rounded-md px-3 text-sm font-medium disabled:opacity-50 sm:h-9 ${
                status === 'CANCELLED'
                  ? 'text-red-700 hover:bg-red-50'
                  : 'bg-gray-900 text-white hover:bg-gray-800'
              }`}
            >
              {status === 'CANCELLED' ? 'Cancelar' : `Marcar ${STATUS_LABEL[status].toLowerCase()}`}
            </button>
          ))}
        </div>
      </div>
    </li>
  );
}
