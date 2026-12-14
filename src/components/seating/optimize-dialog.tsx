'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, Check, Loader2 } from 'lucide-react';
import { seatingApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { SeatingPlan } from '@/lib/seating-rules';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';

type Mode = 'fill' | 'reorganize';

const MODES: { value: Mode; title: string; text: string }[] = [
  { value: 'fill', title: 'Só quem falta', text: 'Quem já tem mesa não sai do lugar.' },
  { value: 'reorganize', title: 'Reorganizar tudo', text: 'Pode trocar pessoas de mesa para cumprir mais regras.' },
];

/**
 * Organizar com regras: primeiro mostra a proposta (nada muda), depois o casal aplica.
 */
export function OptimizeDialog({
  open,
  onOpenChange,
  weddingId,
  onApplied,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weddingId: string;
  onApplied: () => void;
}) {
  const [mode, setMode] = useState<Mode>('fill');
  const [onlyConfirmed, setOnlyConfirmed] = useState(true);
  const [plan, setPlan] = useState<SeatingPlan | null>(null);
  const [loading, setLoading] = useState<'preview' | 'apply' | null>(null);

  const close = (value: boolean) => {
    if (!value) setPlan(null);
    onOpenChange(value);
  };

  const run = async (apply: boolean) => {
    setLoading(apply ? 'apply' : 'preview');
    try {
      const { data } = await seatingApi.optimize({ weddingId, mode, onlyConfirmed, apply });
      if (apply) {
        toast.success(
          [
            data.assigned ? `${data.assigned} ${data.assigned === 1 ? 'pessoa sentada' : 'pessoas sentadas'}` : null,
            data.moved ? `${data.moved} ${data.moved === 1 ? 'mudou' : 'mudaram'} de mesa` : null,
          ]
            .filter(Boolean)
            .join(', ') || 'Nada mudou: as mesas já estavam organizadas.',
        );
        onApplied();
        close(false);
      } else {
        setPlan(data);
      }
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível organizar as mesas.'));
    } finally {
      setLoading(null);
    }
  };

  const changes = plan ? plan.assigned + plan.moved : 0;

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        title="Organizar com regras"
        description="Respeita os lugares de cada mesa, mantém juntos os grupos e as regras “juntos”, e nunca senta lado a lado quem marcou como “separados”."
        className="sm:max-w-2xl"
      >
        {!plan ? (
          <>
            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="sr-only">Como organizar</legend>
              {MODES.map((m) => (
                <label
                  key={m.value}
                  className={`cursor-pointer rounded-2xl border px-4 py-3 text-sm focus-within:ring-2 focus-within:ring-brand ${
                    mode === m.value ? 'border-brand bg-brand/5' : 'border-hairline'
                  }`}
                >
                  <input type="radio" name="optimize-mode" className="sr-only" checked={mode === m.value} onChange={() => setMode(m.value)} />
                  <span className="block font-medium">{m.title}</span>
                  <span className="mt-0.5 block text-ink-soft">{m.text}</span>
                </label>
              ))}
            </fieldset>
            <label className="mt-4 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={onlyConfirmed} onChange={(e) => setOnlyConfirmed(e.target.checked)} className="h-4 w-4 accent-[#A83A5A]" />
              Só quem confirmou presença
            </label>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => close(false)}>
                Cancelar
              </Button>
              <Button onClick={() => run(false)} disabled={loading !== null}>
                {loading === 'preview' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Ver proposta
              </Button>
            </div>
          </>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              <Fact label="Ficam sentados" value={plan.assigned} />
              <Fact label="Mudam de mesa" value={plan.moved} />
              <Fact label="Regras “juntos”" value={plan.together.total ? `${plan.together.kept}/${plan.together.total}` : '-'} />
              <Fact label="Sem lugar" value={plan.unplaced.length} warn={plan.unplaced.length > 0} />
            </dl>

            {(plan.conflicts.length > 0 || plan.unplaced.length > 0 || plan.separated.length > 0) && (
              <ul className="mt-4 space-y-2 text-sm">
                {plan.conflicts.map((c, i) => (
                  <li key={`c${i}`} className="flex gap-2 rounded-xl bg-rose-50 px-3 py-2 text-rose-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    {c.guestA} e {c.guestB} continuam juntos na {c.tableName}: já estavam sentados e não foram mexidos.
                  </li>
                ))}
                {plan.unplaced.length > 0 && (
                  <li className="flex gap-2 rounded-xl bg-amber-50 px-3 py-2 text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    <span>
                      Sem mesa possível: {plan.unplaced.map((g) => g.name).join(', ')}. Falta lugar, ou só sobra lugar ao lado de alguém de
                      quem devem ficar separados. Acrescente uma mesa.
                    </span>
                  </li>
                )}
                {plan.separated.length > 0 && (
                  <li className="rounded-xl bg-paper px-3 py-2 text-ink-soft">
                    Não foi possível juntar: {plan.separated.map((s) => `${s.guestA} e ${s.guestB}`).join('; ')}.
                  </li>
                )}
              </ul>
            )}

            <ul className="mt-4 grid max-h-[40vh] gap-2 overflow-y-auto sm:grid-cols-2">
              {plan.tables.map((t) => (
                <li key={t.id} className="rounded-2xl border border-hairline p-3 text-sm">
                  <p className="flex items-baseline justify-between gap-2">
                    <span className="font-medium">{t.name}</span>
                    <span className="text-xs text-ink-soft">
                      {t.seats}/{t.capacity}
                    </span>
                  </p>
                  <p className="mt-1 leading-relaxed">
                    {t.guests.length === 0 ? (
                      <span className="text-ink-soft">Vazia</span>
                    ) : (
                      t.guests.map((g, i) => (
                        <span key={g.id}>
                          <span className={g.changed ? 'font-medium text-brand' : 'text-ink-soft'}>
                            {g.name}
                            {g.plusOne ? ' +1' : ''}
                          </span>
                          {i < t.guests.length - 1 ? ', ' : ''}
                        </span>
                      ))
                    )}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-ink-soft">A cor destaca quem muda de lugar.</p>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setPlan(null)}>
                Voltar
              </Button>
              <Button onClick={() => run(true)} disabled={loading !== null || changes === 0}>
                {loading === 'apply' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                {changes === 0 ? 'Nada a mudar' : 'Aplicar esta proposta'}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Fact({ label, value, warn }: { label: string; value: number | string; warn?: boolean }) {
  return (
    <div className={`rounded-2xl border px-3 py-2 ${warn ? 'border-amber-300 bg-amber-50' : 'border-hairline'}`}>
      <dt className="text-xs text-ink-soft">{label}</dt>
      <dd className="font-display text-2xl leading-tight">{value}</dd>
    </div>
  );
}
