'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, apiErrorMessage } from '@/lib/api';
import { LABELS, formatDate, label } from '@/components/admin/widgets';
import { Pagination } from '@/components/admin/pagination';

const PAGE_SIZE = 20;

interface UserRow {
  id: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export default function AdminUsersPage() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  const { data, isLoading, error } = useQuery<{ items: UserRow[]; total: number }>({
    queryKey: ['admin-users', search, page],
    queryFn: async () =>
      (await api.get('/admin/platform/users', { params: { search: search || undefined, page, limit: PAGE_SIZE } })).data,
    placeholderData: keepPreviousData,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Utilizadores</h1>
        <p className="mt-1 text-gray-600">Todas as contas da plataforma</p>
      </div>

      <form onSubmit={submit} className="flex w-full gap-2 sm:max-w-md" role="search">
        <label htmlFor="user-search" className="sr-only">
          Pesquisar por email, telefone ou nome
        </label>
        <input
          id="user-search"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Pesquisar por email, telefone ou nome"
          className="h-10 min-w-0 flex-1 rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
        />
        <button type="submit" className="h-10 shrink-0 whitespace-nowrap rounded-md bg-brand px-4 text-sm font-medium text-white hover:bg-brand-dark">
          Pesquisar
        </button>
      </form>

      <div className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
        {error ? (
          <p className="text-sm text-red-700">{apiErrorMessage(error, 'Não foi possível carregar os utilizadores.')}</p>
        ) : isLoading ? (
          <p className="text-sm text-gray-500">A carregar...</p>
        ) : !data || data.items.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum utilizador encontrado.</p>
        ) : (
          <>
            <ul className="divide-y divide-gray-100 text-sm md:hidden">
              {data.items.map((user) => (
                <li key={user.id} className="py-3 first:pt-0">
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0 break-all font-medium text-gray-900">{user.email || user.phone || user.name}</span>
                    <span
                      className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${
                        user.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {user.isActive ? 'Ativa' : 'Inativa'}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-gray-500">
                    <span className="text-gray-700">{label(LABELS.role, user.role)}</span>
                    <span aria-hidden>·</span>
                    <span>Registo: {formatDate(user.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="pb-2 pr-4 font-medium">Email</th>
                    <th className="pb-2 pr-4 font-medium">Papel</th>
                    <th className="pb-2 pr-4 font-medium">Estado</th>
                    <th className="pb-2 font-medium">Registo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.items.map((user) => (
                    <tr key={user.id}>
                      <td className="py-3 pr-4 text-gray-900">{user.email || user.phone || user.name}</td>
                      <td className="py-3 pr-4 text-gray-700">{label(LABELS.role, user.role)}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-medium ${
                            user.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {user.isActive ? 'Ativa' : 'Inativa'}
                        </span>
                      </td>
                      <td className="py-3 text-gray-600">{formatDate(user.createdAt)}</td>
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
