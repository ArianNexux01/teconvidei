import type { ReactNode } from 'react';

/** Rótulos em português para os valores técnicos devolvidos pela API. */
export const LABELS = {
  role: {
    ADMIN: 'Administrador',
    COUPLE_ADMIN: 'Organizador do evento',
    COUPLE_PARTNER: 'Parceiro(a)',
    BRIDESMAID: 'Madrinha',
    GROOMSMAN: 'Padrinho',
    GUEST: 'Convidado',
    VENDOR: 'Fornecedor',
  },
  weddingStatus: {
    PLANNING: 'Em planeamento',
    CONFIRMED: 'Confirmado',
    COMPLETED: 'Concluído',
    CANCELLED: 'Cancelado',
  },
  eventType: {
    WEDDING: 'Casamento',
    BIRTHDAY: 'Aniversário',
    CORPORATE: 'Empresa',
    OTHER: 'Outro',
  },
  plan: {
    FREE: 'Gratuito',
    ESSENTIAL: 'Essencial',
    COMPLETE: 'Completo',
  },
  rsvp: {
    ACCEPTED: 'Aceitaram',
    DECLINED: 'Recusaram',
    MAYBE: 'Talvez',
    PENDING: 'Sem resposta',
  },
  invitation: {
    DRAFT: 'Rascunho',
    SENT: 'Enviado',
    DELIVERED: 'Entregue',
    OPENED: 'Aberto',
    RESPONDED: 'Respondido',
    BOUNCED: 'Devolvido',
  },
  payment: {
    PENDING: 'Pendente',
    PAID: 'Pago',
    FAILED: 'Falhado',
    CANCELLED: 'Cancelado',
    EXPIRED: 'Expirado',
  },
} as const;

export function label(map: Record<string, string>, key: string): string {
  return map[key] ?? key.charAt(0) + key.slice(1).toLowerCase().replace(/_/g, ' ');
}

export function formatKz(value: number): string {
  return `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} Kz`;
}

export function formatNumber(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatDate(value?: string | null): string {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function Panel({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
      <h2 className="text-base font-semibold text-gray-900">{title}</h2>
      {hint && <p className="mt-0.5 text-sm text-gray-500">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Kpi({ title, value, detail }: { title: string; value: string; detail?: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
      <p className="text-sm font-medium text-gray-600">{title}</p>
      <p className="mt-2 break-words text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">{value}</p>
      {detail && <p className="mt-1 text-sm text-gray-500">{detail}</p>}
    </div>
  );
}

/** Lista de barras horizontais, ordenada do maior para o menor. */
export function BarList({
  data,
  labels,
  empty = 'Sem dados ainda',
}: {
  data: Record<string, number>;
  labels?: Record<string, string>;
  empty?: string;
}) {
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...rows.map(([, n]) => n), 1);

  if (rows.length === 0) return <p className="text-sm text-gray-500">{empty}</p>;

  return (
    <ul className="space-y-3">
      {rows.map(([key, count]) => (
        <li key={key}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="min-w-0 truncate text-gray-700">{labels ? label(labels, key) : key}</span>
            <span className="font-medium tabular-nums text-gray-900">{formatNumber(count)}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-gray-100" aria-hidden>
            <div className="h-2 rounded-full bg-brand" style={{ width: `${Math.max((count / max) * 100, 2)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const SEGMENT_COLORS = ['bg-sage', 'bg-brand', 'bg-amber-500', 'bg-gray-300'];

/** Uma barra repartida em segmentos (por exemplo, respostas de RSVP). */
export function StackedBar({ segments }: { segments: { key: string; label: string; value: number }[] }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);

  if (total === 0) return <p className="text-sm text-gray-500">Sem dados ainda</p>;

  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-gray-100" role="img" aria-label="Distribuição">
        {segments.map((s, i) => (
          <div
            key={s.key}
            className={SEGMENT_COLORS[i % SEGMENT_COLORS.length]}
            style={{ width: `${(s.value / total) * 100}%` }}
          />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 text-sm min-[360px]:grid-cols-2">
        {segments.map((s, i) => (
          <li key={s.key} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-gray-700">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${SEGMENT_COLORS[i % SEGMENT_COLORS.length]}`} aria-hidden />
              <span className="truncate">{s.label}</span>
            </span>
            <span className="font-medium tabular-nums text-gray-900">{formatNumber(s.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Colunas por dia (últimos 30 dias). */
export function DailyBars({ data, caption }: { data: { day: string; count: number }[]; caption: string }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <figure>
      <div className="flex h-28 items-end gap-px sm:gap-[3px]" role="img" aria-label={`${caption}: ${total} nos últimos ${data.length} dias`}>
        {data.map((d) => (
          <div
            key={d.day}
            title={`${formatDate(d.day)}: ${d.count}`}
            className={`flex-1 rounded-t-sm ${d.count > 0 ? 'bg-brand' : 'bg-gray-200'}`}
            style={{ height: d.count > 0 ? `${Math.max((d.count / max) * 100, 8)}%` : '3px' }}
          />
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between gap-2 text-xs text-gray-500">
        <span>{formatDate(data[0]?.day)}</span>
        <span>
          {total} {caption.toLowerCase()}
        </span>
        <span>{formatDate(data[data.length - 1]?.day)}</span>
      </figcaption>
    </figure>
  );
}
