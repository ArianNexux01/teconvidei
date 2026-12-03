'use client';

import { useQuery } from '@tanstack/react-query';
import { weddingApi } from '@/lib/api-client';

export function useWedding() {
  return useQuery({
    // A mesma chave do resto do painel: invalidar o evento atualiza tudo
    queryKey: ['my-wedding'],
    queryFn: async () => {
      const { data } = await weddingApi.getMyWedding();
      return data || null;
    },
  });
}

