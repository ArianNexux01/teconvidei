'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { seatingApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { TABLE_SHAPES, Table, seatsTaken } from '@/lib/guests';

const field =
  'mt-1 h-11 w-full rounded-xl border border-hairline/80 bg-white px-3 text-base sm:h-10 sm:text-sm focus:outline-none focus:ring-4 focus:ring-blush focus:border-brand/40';

function ShapePicker({ value, onChange }: { value: string; onChange: (shape: string) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">Formato</legend>
      <div className="mt-1 grid grid-cols-3 gap-2">
        {TABLE_SHAPES.map((shape) => (
          <label
            key={shape.value}
            className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl border px-2 py-2.5 text-xs focus-within:ring-2 focus-within:ring-brand ${
              value === shape.value ? 'border-brand bg-brand/5 font-medium' : 'border-hairline'
            }`}
          >
            <input type="radio" name="shape" value={shape.value} checked={value === shape.value} onChange={() => onChange(shape.value)} className="sr-only" />
            <span
              aria-hidden
              className={`block border-2 border-current ${
                shape.value === 'round' ? 'h-5 w-5 rounded-full' : shape.value === 'square' ? 'h-5 w-5 rounded-sm' : 'h-4 w-8 rounded-sm'
              } ${value === shape.value ? 'text-brand' : 'text-ink-soft'}`}
            />
            {shape.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Criar uma mesa com nome, ou várias numeradas de uma vez. */
export function AddTablesDialog({
  open,
  onOpenChange,
  weddingId,
  suggestedCount,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weddingId: string;
  /** Mesas que faltam para sentar quem vem, para sugerir a quantidade. */
  suggestedCount: number;
  onSaved: () => void;
}) {
  const [mode, setMode] = useState<'many' | 'one'>('many');
  const [name, setName] = useState('');
  const [count, setCount] = useState(5);
  const [capacity, setCapacity] = useState(8);
  const [shape, setShape] = useState('round');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setCount(Math.max(1, Math.min(suggestedCount || 5, 50)));
      setName('');
    }
  }, [open, suggestedCount]);

  const save = async () => {
    setSaving(true);
    try {
      if (mode === 'one') {
        if (!name.trim()) {
          toast.error('Dê um nome à mesa.');
          return;
        }
        await seatingApi.createTable({ weddingId, name: name.trim(), capacity, shape });
        toast.success(`${name.trim()} criada.`);
      } else {
        const { data } = await seatingApi.createTablesBulk({ weddingId, count, capacity, shape });
        toast.success(`${data.created} ${data.created === 1 ? 'mesa criada' : 'mesas criadas'}.`);
      }
      onSaved();
      onOpenChange(false);
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível criar as mesas.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Adicionar mesas">
        <div role="tablist" className="mb-5 grid grid-cols-2 rounded-full bg-blush-soft p-1 text-sm">
          {(['many', 'one'] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`h-10 rounded-full font-medium transition sm:h-9 ${mode === m ? 'bg-white text-brand shadow-sm' : 'text-ink-soft'}`}
            >
              {m === 'many' ? 'Várias iguais' : 'Uma com nome'}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {mode === 'one' ? (
            <div>
              <label htmlFor="table-name" className="text-sm font-medium">
                Nome
              </label>
              <input id="table-name" className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Mesa dos noivos" autoFocus />
            </div>
          ) : (
            <div>
              <label htmlFor="table-count" className="text-sm font-medium">
                Quantas mesas
              </label>
              <input id="table-count" type="number" min={1} max={100} className={field} value={count} onChange={(e) => setCount(Number(e.target.value))} />
              <p className="mt-1 text-xs text-ink-soft">
                Ficam numeradas a seguir às que já existem (Mesa 1, Mesa 2, ...).
                {suggestedCount > 0 && ` Para sentar quem falta precisa de cerca de ${suggestedCount}.`}
              </p>
            </div>
          )}
          <div>
            <label htmlFor="table-capacity" className="text-sm font-medium">
              Lugares {mode === 'many' ? 'por mesa' : ''}
            </label>
            <input id="table-capacity" type="number" min={1} max={100} className={field} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} />
          </div>
          <ShapePicker value={shape} onChange={setShape} />
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? 'A criar...' : mode === 'many' ? `Criar ${count} ${count === 1 ? 'mesa' : 'mesas'}` : 'Criar mesa'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function EditTableDialog({
  table,
  onOpenChange,
  onSaved,
  onDelete,
}: {
  table: Table | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
  onDelete: (table: Table) => void;
}) {
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState(8);
  const [shape, setShape] = useState('round');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (table) {
      setName(table.name);
      setCapacity(table.capacity);
      setShape(table.shape);
    }
  }, [table]);

  const occupied = table ? seatsTaken(table.guests) : 0;

  const save = async () => {
    if (!table) return;
    setSaving(true);
    try {
      await seatingApi.updateTable(table.id, { name: name.trim(), capacity, shape });
      toast.success('Mesa atualizada.');
      onSaved();
      onOpenChange(false);
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível guardar a mesa.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={table !== null} onOpenChange={onOpenChange}>
      <DialogContent title="Editar mesa">
        <div className="space-y-4">
          <div>
            <label htmlFor="edit-table-name" className="text-sm font-medium">
              Nome
            </label>
            <input id="edit-table-name" className={field} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="edit-table-capacity" className="text-sm font-medium">
              Lugares
            </label>
            <input
              id="edit-table-capacity"
              type="number"
              min={Math.max(1, occupied)}
              max={100}
              className={field}
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
            />
            {occupied > 0 && <p className="mt-1 text-xs text-ink-soft">{occupied} ocupados: não pode ter menos lugares do que isso.</p>}
          </div>
          <ShapePicker value={shape} onChange={setShape} />
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="ghost" className="text-rose-700 hover:bg-blush-soft hover:text-rose-800" onClick={() => table && onDelete(table)}>
            Remover mesa
          </Button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={saving || !name.trim() || capacity < occupied}>
              {saving ? 'A guardar...' : 'Guardar'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Distribuição automática: explica o que vai acontecer antes de mexer nas mesas. */
export function AutoAssignDialog({
  open,
  onOpenChange,
  weddingId,
  confirmedUnseated,
  allUnseated,
  freeSeats,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weddingId: string;
  confirmedUnseated: number;
  allUnseated: number;
  freeSeats: number;
  onDone: () => void;
}) {
  const [onlyConfirmed, setOnlyConfirmed] = useState(true);
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    try {
      const { data } = await seatingApi.autoAssign(weddingId, onlyConfirmed);
      if (data.assigned === 0) toast.info('Não havia ninguém para sentar com estes critérios.');
      else
        toast.success(
          `${data.assigned} ${data.assigned === 1 ? 'convidado sentado' : 'convidados sentados'}.` +
            (data.unplaced > 0 ? ` ${data.unplaced} ficaram sem lugar: acrescente mesas.` : ''),
        );
      onDone();
      onOpenChange(false);
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível distribuir os convidados.'));
    } finally {
      setRunning(false);
    }
  };

  const options = [
    { value: true, label: 'Só quem confirmou presença', count: confirmedUnseated },
    { value: false, label: 'Todos menos quem disse que não vem', count: allUnseated },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Distribuir automaticamente"
        description="Senta quem ainda não tem mesa nos lugares livres. Cada grupo ou família fica na mesma mesa sempre que couber, e as regras “juntos” e “separados” são respeitadas. Quem já está sentado não muda."
      >
        <fieldset className="space-y-2">
          <legend className="sr-only">Quem sentar</legend>
          {options.map((option) => (
            <label
              key={String(option.value)}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm focus-within:ring-2 focus-within:ring-brand ${
                onlyConfirmed === option.value ? 'border-brand bg-brand/5' : 'border-hairline'
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <input type="radio" name="auto-who" checked={onlyConfirmed === option.value} onChange={() => setOnlyConfirmed(option.value)} className="h-4 w-4 shrink-0 accent-[#A83A5A]" />
                {option.label}
              </span>
              <span className="shrink-0 text-ink-soft">{option.count}</span>
            </label>
          ))}
        </fieldset>
        <p className="mt-4 text-sm text-ink-soft">Há {freeSeats} {freeSeats === 1 ? 'lugar livre' : 'lugares livres'} nas mesas.</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={run} disabled={running || freeSeats === 0}>
            {running ? 'A distribuir...' : 'Distribuir'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
