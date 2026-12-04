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
    <div className={`rounded-lg border p-3 text-sm ${reached ? 'border-brand bg-sand' : 'border-hairline/70 bg-white'}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="min-w-0 truncate font-medium text-ink">Plano {plan.name}</span>
        <Link href="/dashboard/plano" className="-my-2 shrink-0 py-2 text-xs font-medium text-brand hover:underline">
          {plan.priceKz === 0 ? 'Ver planos' : 'Gerir'}
        </Link>
      </div>

      <p className="mt-1 text-ink-soft">
        {max === null ? `${usage.guests} convidados` : `${usage.guests} de ${max} convidados`}
      </p>

      {max !== null && (
        <div className="mt-2 h-1.5 rounded-full bg-sand/60" aria-hidden>
          <div
            className={`h-1.5 rounded-full ${nearLimit ? 'bg-brand' : 'bg-sage'}`}
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
      )}

      {!compact && reached && (
        <p className="mt-2 text-xs text-ink-soft">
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
