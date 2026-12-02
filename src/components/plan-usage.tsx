'use client';

import Link from 'next/link';
import { useEntitlements } from '@/hooks/use-entitlements';

/** Quanto do plano já foi usado. Fica em destaque quando o limite está perto ou foi atingido. */
export function PlanUsage({ compact = false }: { compact?: boolean }) {
  const { data } = useEntitlements();
  if (!data) return null;

  const { plan, limits, usage } = data;
  const max = limits.maxGuests;
  const ratio = max ? Math.min(usage.guests / max, 1) : 0;
  const reached = max !== null && usage.guests >= max;
  const nearLimit = max !== null && ratio >= 0.8;

  return (
    <div className={`rounded-lg border p-3 text-sm ${reached ? 'border-brand bg-sand' : 'border-gray-200 bg-white'}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-medium text-gray-900">Plano {plan.name}</span>
        <Link href="/dashboard/plano" className="text-xs font-medium text-brand hover:underline">
          {plan.priceKz === 0 ? 'Ver planos' : 'Gerir'}
        </Link>
      </div>

      <p className="mt-1 text-gray-600">
        {max === null ? `${usage.guests} convidados` : `${usage.guests} de ${max} convidados`}
      </p>

      {max !== null && (
        <div className="mt-2 h-1.5 rounded-full bg-gray-100" aria-hidden>
          <div
            className={`h-1.5 rounded-full ${nearLimit ? 'bg-brand' : 'bg-sage'}`}
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
      )}

      {!compact && reached && (
        <p className="mt-2 text-xs text-gray-700">
          Atingiu o limite do plano. Para adicionar mais convidados,{' '}
          <Link href="/dashboard/plano" className="font-medium text-brand underline">
            mude de plano
          </Link>
          .
        </p>
      )}
    </div>
  );
}
