'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, apiErrorMessage } from '@/lib/api';
import { LABELS, formatDate, label } from '@/components/admin/widgets';
import { Pagination } from '@/components/admin/pagination';

const PAGE_SIZE = 20;

interface WeddingRow {
  id: string;
  coupleName1: string;
  coupleName2: string;
  weddingDate: string | null;
  status: string;
  eventType: string;
  createdAt: string;
  plan: { code: string; name: string } | null;
  owner: { email: string | null; phone: string | null };
  _count: { guests: number };
}

export default function AdminWeddingsPage() {
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useQuery<{ items: WeddingRow[]; total: number }>({
    queryKey: ['admin-weddings', page],
    queryFn: async () => (await api.get('/admin/platform/weddings', { params: { page, limit: PAGE_SIZE } })).data,
    placeholderData: keepPreviousData,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Eventos</h1>
        <p className="mt-1 text-gray-600">Todos os eventos criados na plataforma</p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
        {error ? (
          <p className="text-sm text-red-700">{apiErrorMessage(error, 'Não foi possível carregar os eventos.')}</p>
        ) : isLoading ? (
          <p className="text-sm text-gray-500">A carregar...</p>
        ) : !data || data.items.length === 0 ? (
          <p className="text-sm text-gray-500">Ainda não há eventos.</p>
        ) : (
          <>
            <ul className="divide-y divide-gray-100 text-sm md:hidden">
              {data.items.map((wedding) => (
                <li key={wedding.id} className="py-3 first:pt-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="break-words font-medium text-gray-900">
                        {wedding.coupleName1} e {wedding.coupleName2}
                      </div>
                      <div className="text-xs text-gray-500">{label(LABELS.eventType, wedding.eventType)}</div>
                    </div>
                    <span className="shrink-0 rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                      {label(LABELS.weddingStatus, wedding.status)}
                    </span>
                  </div>
                  <div className="mt-1 break-all text-xs text-gray-600">{wedding.owner.email || wedding.owner.phone}</div>
                  <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-gray-500">
                    <span>{formatDate(wedding.weddingDate)}</span>
                    <span aria-hidden>·</span>
                    <span className="tabular-nums">{wedding._count.guests} convidados</span>
                    <span aria-hidden>·</span>
                    <span>{wedding.plan?.name ?? 'Gratuito'}</span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="pb-2 pr-4 font-medium">Evento</th>
                    <th className="pb-2 pr-4 font-medium">Organizador</th>
                    <th className="pb-2 pr-4 font-medium">Data</th>
                    <th className="pb-2 pr-4 text-right font-medium">Convidados</th>
                    <th className="pb-2 pr-4 font-medium">Plano</th>
                    <th className="pb-2 font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.items.map((wedding) => (
                    <tr key={wedding.id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-gray-900">
                          {wedding.coupleName1} e {wedding.coupleName2}
                        </div>
                        <div className="text-xs text-gray-500">{label(LABELS.eventType, wedding.eventType)}</div>
                      </td>
                      <td className="py-3 pr-4 text-gray-700">{wedding.owner.email || wedding.owner.phone}</td>
                      <td className="py-3 pr-4 text-gray-600">{formatDate(wedding.weddingDate)}</td>
                      <td className="py-3 pr-4 text-right tabular-nums text-gray-900">{wedding._count.guests}</td>
                      <td className="py-3 pr-4 text-gray-700">{wedding.plan?.name ?? 'Gratuito'}</td>
                      <td className="py-3 text-gray-700">{label(LABELS.weddingStatus, wedding.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} total={data.total} limit={PAGE_SIZE} onChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
