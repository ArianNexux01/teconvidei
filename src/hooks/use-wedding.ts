'use client';

import { useQuery } from '@tanstack/react-query';
import { weddingApi } from '@/lib/api-client';

export function useWedding() {
  return useQuery({
    queryKey: ['wedding'],
    queryFn: async () => {
      const { data } = await weddingApi.getMyWedding();
      return data;
    },
  });
}

