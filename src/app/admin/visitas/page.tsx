'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, apiErrorMessage } from '@/lib/api';
import { BarList, DailyBars, Kpi, Panel, formatNumber } from '@/components/admin/widgets';

interface VisitsSummary {
  generatedAt: string;
  days: number;
  totals: { visitorsToday: number; visits7Days: number; visitsPeriod: number; viewsPeriod: number };
  series: { day: string; visitors: number; views: number }[];
  topPages: { path: string; views: number; visitors: number }[];
  topReferrers: { host: string; visits: number }[];
}

const RANGES = [7, 30, 90];

const PAGE_LABELS: Record<string, string> = {
  '/': 'Página inicial',
  '/convite/[token]': 'Convites pessoais',
  '/rsvp/[token]': 'Confirmação de presença',
  '/voz/[token]': 'Livro de vozes (gravar)',
  '/ouvir/[token]': 'Livro de vozes (ouvir)',
  '/auth/login': 'Entrar',
  '/auth/register': 'Criar conta',
};

const pageLabel = (path: string) =>
  PAGE_LABELS[path] ?? (path.startsWith('/e/') ? `Site do evento ${path.slice(3)}` : path);

export default function AdminVisitsPage() {
  const [days, setDays] = useState(30);
  const { data, isLoading, error } = useQuery<VisitsSummary>({
    queryKey: ['admin-visits', days],
    queryFn: async () => (await api.get('/admin/platform/visits', { params: { days } })).data,
    refetchInterval: 60_000,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Visitas ao site</h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">
            Quantas pessoas abriram o site, sem cookies e sem guardar o IP. Cada pessoa conta uma vez por dia; somando vários
            dias obtêm-se visitas, porque não se segue ninguém de um dia para o outro. Robôs e áreas privadas ficam de fora.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-gray-200 bg-white p-1" role="group" aria-label="Período">
          {RANGES.map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setDays(range)}
              aria-pressed={days === range}
              className={`rounded-md px-3 py-1.5 text-sm ${days === range ? 'bg-sand font-medium text-brand' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              {range} dias
            </button>
          ))}
        </div>
      </div>

      {isLoading && <p className="text-sm text-gray-500">A carregar visitas...</p>}
      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {apiErrorMessage(error, 'Não foi possível carregar as visitas.')}
        </p>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi title="Visitantes hoje" value={formatNumber(data.totals.visitorsToday)} />
            <Kpi title="Visitas em 7 dias" value={formatNumber(data.totals.visits7Days)} />
            <Kpi title={`Visitas em ${data.days} dias`} value={formatNumber(data.totals.visitsPeriod)} />
            <Kpi title={`Páginas vistas em ${data.days} dias`} value={formatNumber(data.totals.viewsPeriod)} />
          </div>

          <Panel title="Visitantes por dia" hint="Passe o rato por cima de uma coluna para ver o dia.">
            <DailyBars data={data.series.map((point) => ({ day: point.day, count: point.visitors }))} caption="Visitas" />
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Páginas mais vistas" hint="Os convites e confirmações aparecem juntos: os links pessoais nunca são guardados.">
              <BarList
                data={Object.fromEntries(data.topPages.map((page) => [pageLabel(page.path), page.views]))}
                empty="Ainda não há visitas registadas."
              />
            </Panel>
            <Panel title="De onde vêm" hint="Sites que trouxeram visitas (Instagram, Facebook, Google...).">
              <BarList
                data={Object.fromEntries(data.topReferrers.map((ref) => [ref.host, ref.visits]))}
                empty="Ainda sem visitas vindas de outros sites."
              />
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
