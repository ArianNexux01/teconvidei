'use client';

import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertTriangle, HeartHandshake, Link2, MessageCircle, Plus, Search, Trash2, Unlink } from 'lucide-react';
import { seatingApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { Guest, guestName } from '@/lib/guests';
import { RULE_LABEL, SeatingConflicts, SeatingRule, SeatingRuleKind } from '@/lib/seating-rules';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';

export function useSeatingRules(weddingId?: string) {
  return useQuery<SeatingRule[]>({
    queryKey: ['seating-rules', weddingId],
    queryFn: async () => (await seatingApi.rules(weddingId!)).data,
    enabled: !!weddingId,
  });
}

export function useSeatingConflicts(weddingId?: string) {
  return useQuery<SeatingConflicts>({
    queryKey: ['seating-conflicts', weddingId],
    queryFn: async () => (await seatingApi.conflicts(weddingId!)).data,
    enabled: !!weddingId,
  });
}

/** Recarrega regras e conflitos (depois de mexer em mesas ou regras). */
export function useRefreshRules() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['seating-rules'] });
    queryClient.invalidateQueries({ queryKey: ['seating-conflicts'] });
  };
}

/**
 * "Juntos e separados": o casal marca quem deve ficar à mesma mesa e quem não pode, de forma
 * privada. Mostra o que a distribuição atual quebra e os pedidos que os convidados fizeram no RSVP.
 */
export function AffinityPanel({ weddingId, guests, onChanged }: { weddingId: string; guests: Guest[]; onChanged: () => void }) {
  const { data: rules = [] } = useSeatingRules(weddingId);
  const { data: conflicts } = useSeatingConflicts(weddingId);
  const refreshRules = useRefreshRules();
  const [creating, setCreating] = useState<{ a?: string; b?: string; kind?: SeatingRuleKind } | null>(null);
  const [showAll, setShowAll] = useState(false);

  const issues = (conflicts?.apartTogether.length ?? 0) + (conflicts?.togetherApart.length ?? 0);
  const wishes = (conflicts?.wishes ?? []).filter((w) => w.suggestions.length > 0);
  const unmatchedWishes = (conflicts?.wishes ?? []).filter((w) => w.suggestions.length === 0);
  const visibleRules = showAll ? rules : rules.slice(0, 6);

  const remove = async (rule: SeatingRule) => {
    try {
      await seatingApi.deleteRule(rule.id);
      refreshRules();
      onChanged();
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível remover a regra.'));
    }
  };

  const joinFromWish = async (guestId: string, otherId: string) => {
    try {
      await seatingApi.saveRule({ weddingId, guestAId: guestId, guestBId: otherId, kind: 'TOGETHER', note: 'Pedido no RSVP' });
      toast.success('Regra criada: ficam juntos.');
      refreshRules();
      onChanged();
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível criar a regra.'));
    }
  };

  return (
    <section
      aria-labelledby="affinity-title"
      className="rounded-[1.5rem] border border-hairline/70 bg-white p-4 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 id="affinity-title" className="flex items-center gap-2 font-medium">
            <HeartHandshake className="h-5 w-5 text-brand" aria-hidden />
            Juntos e separados
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Marque quem deve ficar à mesma mesa e quem não pode. Só vocês veem estas regras. A distribuição automática respeita-as.
          </p>
        </div>
        <Button size="sm" variant="outline" className="shrink-0" onClick={() => setCreating({})}>
          <Plus className="mr-1.5 h-4 w-4" /> Nova regra
        </Button>
      </div>

      {issues > 0 && conflicts && (
        <ul className="mt-4 space-y-2" aria-label="Regras quebradas nas mesas atuais">
          {conflicts.apartTogether.map((c) => (
            <li key={c.ruleId} className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>
                <strong className="font-medium">{c.guestA.name}</strong> e <strong className="font-medium">{c.guestB.name}</strong> estão
                juntos na {c.tableName}, mas marcou que devem ficar separados.
              </span>
            </li>
          ))}
          {conflicts.togetherApart.map((c) => (
            <li key={c.ruleId} className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <Unlink className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>
                <strong className="font-medium">{c.guestA.name}</strong> ({c.tableA}) e <strong className="font-medium">{c.guestB.name}</strong> ({c.tableB})
                deviam ficar juntos.
              </span>
            </li>
          ))}
        </ul>
      )}

      {wishes.length > 0 && (
        <div className="mt-5">
          <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">
            <MessageCircle className="h-4 w-4" aria-hidden /> Pedidos no RSVP
          </h3>
          <ul className="mt-2 space-y-2">
            {wishes.map((w) => (
              <li key={w.guest.id} className="rounded-xl bg-paper px-3 py-2.5 text-sm">
                <p>
                  <span className="font-medium">{w.guest.name}</span>: <span className="italic text-ink-soft">&ldquo;{w.wish}&rdquo;</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {w.suggestions.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => joinFromWish(w.guest.id, s.id)}
                      className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-full border border-hairline bg-white px-3 text-xs font-medium text-brand hover:border-brand/50"
                    >
                      <Link2 className="h-3.5 w-3.5" aria-hidden /> Juntar com {s.name}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {unmatchedWishes.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-ink-soft">
            {unmatchedWishes.length} {unmatchedWishes.length === 1 ? 'pedido' : 'pedidos'} sem nome reconhecido na lista
          </summary>
          <ul className="mt-2 space-y-1.5">
            {unmatchedWishes.map((w) => (
              <li key={w.guest.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2">
                <span>
                  <span className="font-medium">{w.guest.name}</span>: <span className="italic text-ink-soft">&ldquo;{w.wish}&rdquo;</span>
                </span>
                <button onClick={() => setCreating({ a: w.guest.id, kind: 'TOGETHER' })} className="text-xs font-medium text-brand hover:underline">
                  Escolher pessoa
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      {rules.length > 0 ? (
        <div className="mt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Regras ({rules.length})</h3>
          <ul className="mt-2 divide-y divide-hairline/70">
            {visibleRules.map((rule) => (
              <li key={rule.id} className="flex items-center gap-3 py-2 text-sm">
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    rule.kind === 'APART' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {RULE_LABEL[rule.kind]}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {rule.guestA.name} <span className="text-ink-soft">e</span> {rule.guestB.name}
                  {rule.note && <span className="text-ink-soft"> · {rule.note}</span>}
                </span>
                <button
                  onClick={() => remove(rule)}
                  aria-label={`Remover a regra entre ${rule.guestA.name} e ${rule.guestB.name}`}
                  className="shrink-0 rounded p-2 text-ink-soft hover:bg-blush-soft hover:text-rose-700 sm:p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          {rules.length > 6 && (
            <button onClick={() => setShowAll((v) => !v)} className="mt-1 text-xs font-medium text-brand hover:underline">
              {showAll ? 'Mostrar menos' : `Ver todas (${rules.length})`}
            </button>
          )}
        </div>
      ) : (
        issues === 0 &&
        wishes.length === 0 && (
          <p className="mt-4 rounded-xl border border-dashed border-blush-deep px-3 py-3 text-center text-xs text-ink-soft">
            Ainda não há regras. Exemplos: o casal de padrinhos fica junto; duas famílias zangadas ficam em mesas diferentes.
          </p>
        )
      )}

      <RuleDialog
        open={creating !== null}
        initial={creating ?? {}}
        onOpenChange={(open) => !open && setCreating(null)}
        weddingId={weddingId}
        guests={guests}
        onSaved={() => {
          refreshRules();
          onChanged();
        }}
      />
    </section>
  );
}

function GuestPicker({
  id,
  label,
  guests,
  value,
  exclude,
  onChange,
}: {
  id: string;
  label: string;
  guests: Guest[];
  value?: string;
  exclude?: string;
  onChange: (id: string) => void;
}) {
  const [term, setTerm] = useState('');
  const selected = guests.find((g) => g.id === value);
  const matches = useMemo(() => {
    const t = term.trim().toLowerCase();
    return guests
      .filter((g) => g.id !== exclude && (!t || [guestName(g), g.familyGroup].some((v) => v?.toLowerCase().includes(t))))
      .slice(0, 8);
  }, [guests, term, exclude]);

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {selected ? (
        <div className="mt-1 flex items-center justify-between gap-2 rounded-xl border border-brand/40 bg-brand/5 px-3 py-2 text-sm">
          <span className="truncate font-medium">{guestName(selected)}</span>
          <button onClick={() => onChange('')} className="shrink-0 text-xs font-medium text-brand hover:underline">
            Trocar
          </button>
        </div>
      ) : (
        <>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input
              id={id}
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Procurar pelo nome ou grupo"
              autoComplete="off"
              className="h-11 w-full rounded-xl border border-hairline/80 bg-white pl-9 pr-3 text-base focus:border-brand/40 focus:outline-none focus:ring-4 focus:ring-blush sm:h-10 sm:text-sm"
            />
          </div>
          <ul className="mt-1 max-h-44 overflow-y-auto rounded-xl border border-hairline/70" role="listbox" aria-label={label}>
            {matches.length === 0 ? (
              <li className="px-3 py-2 text-sm text-ink-soft">Ninguém encontrado.</li>
            ) : (
              matches.map((g) => (
                <li key={g.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => {
                      onChange(g.id);
                      setTerm('');
                    }}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-blush-soft"
                  >
                    <span className="truncate">{guestName(g)}</span>
                    {g.familyGroup && <span className="shrink-0 text-xs text-ink-soft">{g.familyGroup}</span>}
                  </button>
                </li>
              ))
            )}
          </ul>
        </>
      )}
    </div>
  );
}

function RuleDialog({
  open,
  initial,
  onOpenChange,
  weddingId,
  guests,
  onSaved,
}: {
  open: boolean;
  initial: { a?: string; b?: string; kind?: SeatingRuleKind };
  onOpenChange: (open: boolean) => void;
  weddingId: string;
  guests: Guest[];
  onSaved: () => void;
}) {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [kind, setKind] = useState<SeatingRuleKind>('APART');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastOpen, setLastOpen] = useState(false);

  // Repõe o formulário de cada vez que abre
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) {
      setA(initial.a ?? '');
      setB(initial.b ?? '');
      setKind(initial.kind ?? 'APART');
      setNote('');
    }
  }

  const candidates = guests.filter((g) => g.rsvpStatus !== 'DECLINED');

  const save = async () => {
    setSaving(true);
    try {
      await seatingApi.saveRule({ weddingId, guestAId: a, guestBId: b, kind, note: note.trim() || undefined });
      toast.success(kind === 'APART' ? 'Vão ficar em mesas diferentes.' : 'Vão ficar à mesma mesa.');
      onSaved();
      onOpenChange(false);
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível guardar a regra.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Nova regra" description="Se o par já tiver uma regra, esta substitui-a.">
        <div className="space-y-4">
          <fieldset>
            <legend className="text-sm font-medium">Estas duas pessoas</legend>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {(['APART', 'TOGETHER'] as const).map((k) => (
                <label
                  key={k}
                  className={`flex cursor-pointer items-center justify-center rounded-2xl border px-3 py-2.5 text-sm focus-within:ring-2 focus-within:ring-brand ${
                    kind === k ? 'border-brand bg-brand/5 font-medium text-brand' : 'border-hairline'
                  }`}
                >
                  <input type="radio" name="rule-kind" className="sr-only" checked={kind === k} onChange={() => setKind(k)} />
                  {k === 'APART' ? 'Ficam separadas' : 'Ficam juntas'}
                </label>
              ))}
            </div>
          </fieldset>
          <GuestPicker id="rule-guest-a" label="Primeira pessoa" guests={candidates} value={a} exclude={b} onChange={setA} />
          <GuestPicker id="rule-guest-b" label="Segunda pessoa" guests={candidates} value={b} exclude={a} onChange={setB} />
          <div>
            <label htmlFor="rule-note" className="text-sm font-medium">
              Nota <span className="font-normal text-ink-soft">(opcional, só para vocês)</span>
            </label>
            <input
              id="rule-note"
              value={note}
              maxLength={200}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-hairline/80 px-3 text-base focus:border-brand/40 focus:outline-none focus:ring-4 focus:ring-blush sm:h-10 sm:text-sm"
            />
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving || !a || !b}>
            {saving ? 'A guardar...' : 'Guardar regra'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
