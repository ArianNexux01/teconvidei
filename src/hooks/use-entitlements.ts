'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useWedding } from '@/hooks/use-wedding';

export interface Entitlements {
  plan: { code: string; name: string; priceKz: number; features: string[]; isCustom: boolean };
  activatedAt: string | null;
  limits: { maxGuests: number | null; maxPhotos: number | null; includedPrints: number };
  usage: { guests: number; photos: number; printsUsed: number };
}

/** Plano, limites e utilização do casamento do utilizador. */
export function useEntitlements() {
  const { data: wedding } = useWedding();

  return useQuery<Entitlements>({
    queryKey: ['entitlements', wedding?.id],
    enabled: !!wedding?.id,
    queryFn: async () => (await api.get('/billing/entitlements', { params: { weddingId: wedding.id } })).data,
  });
}
