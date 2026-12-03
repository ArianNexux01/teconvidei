'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { guestsApi, invitationsApi, seatingApi, weddingApi } from '@/lib/api-client';
import type { Guest, Invitation, Table } from '@/lib/guests';

/** Evento do utilizador. A mesma chave em todo o painel, para uma só cache. */
export function useMyWedding() {
  return useQuery({
    queryKey: ['my-wedding'],
    queryFn: async () => (await weddingApi.getMyWedding()).data || null,
  });
}

export function useGuests(weddingId?: string) {
  return useQuery<Guest[]>({
    queryKey: ['guests', weddingId],
    queryFn: async () => (await guestsApi.getAll(weddingId!)).data,
    enabled: !!weddingId,
  });
}

export function useTables(weddingId?: string) {
  return useQuery<Table[]>({
    queryKey: ['tables', weddingId],
    queryFn: async () => (await seatingApi.getTables(weddingId!)).data,
    enabled: !!weddingId,
  });
}

/** Convites; enquanto algum estiver a ser enviado, consulta o progresso a cada 2 segundos. */
export function useInvitations(weddingId?: string) {
  const queryClient = useQueryClient();
  return useQuery<Invitation[]>({
    queryKey: ['invitations', weddingId],
    queryFn: async () => {
      const data: Invitation[] = (await invitationsApi.getAll(weddingId!)).data;
      // Quando um envio termina, a data de envio de cada convidado muda: atualiza a lista
      const previous = queryClient.getQueryData<Invitation[]>(['invitations', weddingId]);
      const wasSending = previous?.some((inv) => inv.status === 'SENDING');
      if (wasSending && !data.some((inv) => inv.status === 'SENDING')) {
        queryClient.invalidateQueries({ queryKey: ['guests', weddingId] });
      }
      return data;
    },
    enabled: !!weddingId,
    refetchInterval: (query) => (query.state.data?.some((inv) => inv.status === 'SENDING') ? 2000 : false),
  });
}

/** Depois de mexer em convidados ou mesas, tudo o que depende deles é recarregado. */
export function useRefreshEventData() {
  const queryClient = useQueryClient();
  return () => {
    for (const key of ['guests', 'tables', 'guest-statistics', 'invitations', 'entitlements']) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
}
