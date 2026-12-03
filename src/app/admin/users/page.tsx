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
        <h1 className="text-3xl font-bold text-gray-900">Utilizadores</h1>
        <p className="mt-1 text-gray-600">Todas as contas da plataforma</p>
      </div>

      <form onSubmit={submit} className="flex max-w-md gap-2" role="search">
        <label htmlFor="user-search" className="sr-only">
          Pesquisar por email, telefone ou nome
        </label>
        <input
          id="user-search"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Pesquisar por email, telefone ou nome"
          className="h-10 flex-1 rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
        />
        <button type="submit" className="h-10 rounded-md bg-brand px-4 text-sm font-medium text-white hover:bg-brand-dark">
          Pesquisar
        </button>
      </form>

      <div className="rounded-lg border border-gray-200 bg-white p-5">
        {error ? (
          <p className="text-sm text-red-700">{apiErrorMessage(error, 'Não foi possível carregar os utilizadores.')}</p>
        ) : isLoading ? (
          <p className="text-sm text-gray-500">A carregar...</p>
        ) : !data || data.items.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum utilizador encontrado.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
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
