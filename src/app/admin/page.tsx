'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { api, apiErrorMessage } from '@/lib/api';
import { BarList, DailyBars, Kpi, LABELS, Panel, StackedBar, formatDate, formatKz, formatNumber, label } from '@/components/admin/widgets';

interface PlatformStats {
  generatedAt: string;
  users: { total: number; active: number; newLast30Days: number; byRole: Record<string, number> };
  weddings: {
    total: number;
    newLast30Days: number;
    upcoming: number;
    byStatus: Record<string, number>;
    byEventType: Record<string, number>;
    byPlan: Record<string, number>;
  };
  guests: { total: number; invitationSent: number; checkedIn: number; byRsvp: Record<string, number> };
  invitations: { total: number; byStatus: Record<string, number> };
  revenue: {
    totalPaidKz: number;
    paidCount: number;
    paidLast30DaysKz: number;
    paidLast30DaysCount: number;
    byStatus: Record<string, { count: number; amountKz: number }>;
    recent: {
      id: string;
      status: string;
      method: string;
      amountKz: number;
      simulated: boolean;
      createdAt: string;
      user: { email: string | null; phone: string | null };
      plan: { name: string } | null;
      printOrder: { quantity: number } | null;
      wedding: { coupleName1: string; coupleName2: string } | null;
    }[];
  };
  marketplace: { vendorProfiles: number; vendorProfilesActive: number; contractsByStatus: Record<string, number> };
  content: { gifts: number; photos: number };
  series: { days: number; signups: { day: string; count: number }[]; weddings: { day: string; count: number }[] };
}

export default function AdminDashboard() {
  const { data, isLoading, error, dataUpdatedAt } = useQuery<PlatformStats>({
    queryKey: ['admin-platform-stats'],
    queryFn: async () => (await api.get('/admin/platform/stats')).data,
    refetchInterval: 60_000,
  });

  const { data: templateStats } = useQuery({
    queryKey: ['template-stats'],
    queryFn: async () => (await api.get('/admin/templates/stats')).data,
  });

  if (isLoading) {
    return <p className="text-sm text-gray-500">A carregar estatísticas...</p>;
  }

  if (error || !data) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        {apiErrorMessage(error, 'Não foi possível carregar as estatísticas.')}
      </div>
    );
  }

  const rsvpTotal = data.guests.total;
  const answered = (data.guests.byRsvp.ACCEPTED ?? 0) + (data.guests.byRsvp.DECLINED ?? 0) + (data.guests.byRsvp.MAYBE ?? 0);
  const responseRate = rsvpTotal > 0 ? Math.round((answered / rsvpTotal) * 100) : 0;
  const checkInRate =
    data.guests.invitationSent > 0 ? Math.round((data.guests.checkedIn / data.guests.invitationSent) * 100) : 0;

  const rsvpSegments = ['ACCEPTED', 'DECLINED', 'MAYBE', 'PENDING'].map((key) => ({
    key,
    label: LABELS.rsvp[key as keyof typeof LABELS.rsvp],
    value: data.guests.byRsvp[key] ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-2">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Visão geral da plataforma</h1>
          <p className="mt-1 text-gray-600">
            Atualizado às {new Date(dataUpdatedAt || data.generatedAt).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-brand">
          <Link href="/admin/users" className="inline-flex min-h-10 items-center hover:underline sm:min-h-0">Utilizadores</Link>
          <Link href="/admin/weddings" className="inline-flex min-h-10 items-center hover:underline sm:min-h-0">Eventos</Link>
          <Link href="/admin/templates" className="inline-flex min-h-10 items-center hover:underline sm:min-h-0">Modelos de convite</Link>
        </nav>
      </div>

      {/* Indicadores principais */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          title="Utilizadores"
          value={formatNumber(data.users.total)}
          detail={`${formatNumber(data.users.newLast30Days)} novos nos últimos 30 dias`}
        />
        <Kpi
          title="Eventos"
          value={formatNumber(data.weddings.total)}
          detail={`${formatNumber(data.weddings.upcoming)} por realizar`}
        />
        <Kpi
          title="Convidados"
          value={formatNumber(data.guests.total)}
          detail={`${responseRate}% já responderam`}
        />
        <Kpi
          title="Receita"
          value={formatKz(data.revenue.totalPaidKz)}
          detail={`${formatKz(data.revenue.paidLast30DaysKz)} nos últimos 30 dias`}
        />
      </div>

      {/* Crescimento */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Novos utilizadores" hint="Registos por dia, últimos 30 dias">
          <DailyBars data={data.series.signups} caption="Registos" />
        </Panel>
        <Panel title="Novos eventos" hint="Eventos criados por dia, últimos 30 dias">
          <DailyBars data={data.series.weddings} caption="Eventos" />
        </Panel>
      </div>

      {/* Eventos e utilizadores */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Eventos por plano">
          <BarList data={data.weddings.byPlan} labels={LABELS.plan} />
        </Panel>
        <Panel title="Eventos por estado">
          <BarList data={data.weddings.byStatus} labels={LABELS.weddingStatus} />
          <div className="mt-5 border-t border-gray-100 pt-4">
            <p className="mb-3 text-sm font-medium text-gray-700">Por tipo</p>
            <BarList data={data.weddings.byEventType} labels={LABELS.eventType} />
          </div>
        </Panel>
        <Panel title="Utilizadores por papel" hint={`${formatNumber(data.users.active)} de ${formatNumber(data.users.total)} contas ativas`}>
          <BarList data={data.users.byRole} labels={LABELS.role} />
        </Panel>
      </div>

      {/* Convites e presença */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Respostas dos convidados" hint={`Taxa de resposta: ${responseRate}%`}>
          <StackedBar segments={rsvpSegments} />
        </Panel>
        <Panel title="Convites" hint={`${formatNumber(data.invitations.total)} convites criados`}>
          <BarList data={data.invitations.byStatus} labels={LABELS.invitation} />
        </Panel>
        <Panel title="Entrada nos eventos" hint="Convites validados à porta">
          <p className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
            {formatNumber(data.guests.checkedIn)}
            <span className="ml-2 text-sm sm:text-base font-normal text-gray-500">de {formatNumber(data.guests.invitationSent)} convidados com convite enviado</span>
          </p>
          <div className="mt-4 h-2 rounded-full bg-gray-100" aria-hidden>
            <div className="h-2 rounded-full bg-sage" style={{ width: `${checkInRate}%` }} />
          </div>
          <p className="mt-2 text-sm text-gray-500">{checkInRate}% já entraram</p>
        </Panel>
      </div>

      {/* Receita */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Pagamentos por estado" hint="Só pagamentos reais">
          {Object.keys(data.revenue.byStatus).length === 0 ? (
            <p className="text-sm text-gray-500">Ainda não há pagamentos.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {Object.entries(data.revenue.byStatus).map(([status, info]) => (
                <li key={status} className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 text-gray-700">{label(LABELS.payment, status)}</span>
                  <span className="whitespace-nowrap tabular-nums text-gray-900">
                    <strong className="font-medium">{formatNumber(info.count)}</strong>
                    <span className="ml-2 text-gray-500">{formatKz(info.amountKz)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="min-w-0 lg:col-span-2">
          <Panel title="Últimos pagamentos">
            {data.revenue.recent.length === 0 ? (
              <p className="text-sm text-gray-500">Ainda não há pagamentos.</p>
            ) : (
              <>
              <ul className="divide-y divide-gray-100 text-sm md:hidden">
                {data.revenue.recent.map((p) => (
                  <li key={p.id} className="py-3 first:pt-0">
                    <div className="flex items-start justify-between gap-3">
                      <span className="min-w-0 break-words font-medium text-gray-900">{p.user.email || p.user.phone}</span>
                      <span className="whitespace-nowrap tabular-nums text-gray-900">{formatKz(p.amountKz)}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                      <span>{formatDate(p.createdAt)}</span>
                      <span aria-hidden>·</span>
                      <span>
                        {p.plan
                          ? p.plan.name
                          : p.printOrder
                            ? `Convites impressos (${p.printOrder.quantity})`
                            : '—'}
                      </span>
                      <span aria-hidden>·</span>
                      <span className="text-gray-700">{label(LABELS.payment, p.status)}</span>
                      {p.simulated && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">teste</span>}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="pb-2 pr-4 font-medium">Data</th>
                      <th className="pb-2 pr-4 font-medium">Conta</th>
                      <th className="pb-2 pr-4 font-medium">Plano</th>
                      <th className="pb-2 pr-4 text-right font-medium">Valor</th>
                      <th className="pb-2 font-medium">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.revenue.recent.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2 pr-4 text-gray-600">{formatDate(p.createdAt)}</td>
                        <td className="py-2 pr-4 text-gray-900">{p.user.email || p.user.phone}</td>
                        <td className="py-2 pr-4 text-gray-700">{p.plan
                            ? p.plan.name
                            : p.printOrder
                              ? `Convites impressos (${p.printOrder.quantity})`
                              : '—'}
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums text-gray-900">{formatKz(p.amountKz)}</td>
                        <td className="py-2 text-gray-700">
                          {label(LABELS.payment, p.status)}
                          {p.simulated && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">teste</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </>
            )}
          </Panel>
        </div>
      </div>

      {/* Marketplace e conteúdo */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Fornecedores" hint={`${formatNumber(data.marketplace.vendorProfilesActive)} de ${formatNumber(data.marketplace.vendorProfiles)} perfis ativos`}>
          <p className="mb-3 text-sm font-medium text-gray-700">Contratos por estado</p>
          <BarList data={data.marketplace.contractsByStatus} empty="Ainda não há contratos" />
        </Panel>
        <Panel title="Conteúdo">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-700">Presentes na lista</dt>
              <dd className="font-medium tabular-nums text-gray-900">{formatNumber(data.content.gifts)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-700">Fotos enviadas</dt>
              <dd className="font-medium tabular-nums text-gray-900">{formatNumber(data.content.photos)}</dd>
            </div>
          </dl>
        </Panel>
        {templateStats && (
          <Panel title="Modelos de convite">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-700">Ativos</dt>
                <dd className="font-medium tabular-nums text-gray-900">{templateStats.active ?? 0}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-700">Total</dt>
                <dd className="font-medium tabular-nums text-gray-900">{templateStats.total ?? 0}</dd>
              </div>
            </dl>
          </Panel>
        )}
      </div>
    </div>
  );
}
