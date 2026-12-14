'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { AlertTriangle, Check, Loader2, Pencil, Plus, Search, Sparkles, Table2, Users, Wand2, X } from 'lucide-react';
import { seatingApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { useGuests, useMyWedding, useRefreshEventData, useTables } from '@/hooks/use-event-data';
import { Guest, RSVP, Table, guestName, initials, seatsTaken } from '@/lib/guests';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { TableVisual } from '@/components/seating/table-visual';
import { AddTablesDialog, AutoAssignDialog, EditTableDialog } from '@/components/seating/table-dialogs';
import { AffinityPanel, useRefreshRules, useSeatingConflicts } from '@/components/seating/affinity-panel';
import { OptimizeDialog } from '@/components/seating/optimize-dialog';

const DRAG_TYPE = 'application/x-guest-ids';

export default function SeatingPage() {
  const refreshEvent = useRefreshEventData();
  const refreshRules = useRefreshRules();
  // Mexer nas mesas muda também os conflitos das regras
  const refresh = () => {
    refreshEvent();
    refreshRules();
  };
  const { data: wedding, isLoading: loadingWedding } = useMyWedding();
  const { data: guests = [] } = useGuests(wedding?.id);
  const { data: tables = [], isLoading } = useTables(wedding?.id);
  const { data: conflicts } = useSeatingConflicts(wedding?.id);
  const conflictTables = useMemo(() => new Set((conflicts?.apartTogether ?? []).map((c) => c.tableId)), [conflicts]);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [onlyConfirmed, setOnlyConfirmed] = useState(false);
  const [dragSeats, setDragSeats] = useState<number | null>(null);
  const [busyTable, setBusyTable] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [autoOpen, setAutoOpen] = useState(false);
  const [optimizeOpen, setOptimizeOpen] = useState(false);
  const [editing, setEditing] = useState<Table | null>(null);
  const [deleting, setDeleting] = useState<Table | null>(null);

  const guestById = useMemo(() => new Map(guests.map((g) => [g.id, g])), [guests]);
  const comingGuests = guests.filter((g) => g.rsvpStatus !== 'DECLINED');
  const unseated = comingGuests.filter((g) => !g.tableId);
  const confirmedUnseated = unseated.filter((g) => g.rsvpStatus === 'ACCEPTED');

  const capacity = tables.reduce((sum, t) => sum + t.capacity, 0);
  const occupied = tables.reduce((sum, t) => sum + seatsTaken(t.guests), 0);
  const peopleComing = seatsTaken(comingGuests);
  const freeSeats = capacity - occupied;
  const seatsMissing = Math.max(0, seatsTaken(unseated) - freeSeats);
  const suggestedTables = Math.ceil(seatsMissing / 8);

  // Lista "Por sentar", agrupada por família/grupo
  const groups = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = unseated.filter(
      (g) =>
        (!onlyConfirmed || g.rsvpStatus === 'ACCEPTED') &&
        (!term || [guestName(g), g.familyGroup].some((v) => v?.toLowerCase().includes(term))),
    );
    const map = new Map<string, Guest[]>();
    for (const guest of list) {
      const key = guest.familyGroup?.trim() || 'Sem grupo';
      map.set(key, [...(map.get(key) ?? []), guest]);
    }
    return [...map.entries()].sort(([a], [b]) => (a === 'Sem grupo' ? 1 : b === 'Sem grupo' ? -1 : a.localeCompare(b)));
  }, [unseated, search, onlyConfirmed]);

  const selectedGuests = [...selected].map((id) => guestById.get(id)).filter(Boolean) as Guest[];
  const selectedSeats = seatsTaken(selectedGuests);

  const toggle = (ids: string[], on?: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      const turnOn = on ?? !ids.every((id) => next.has(id));
      ids.forEach((id) => (turnOn ? next.add(id) : next.delete(id)));
      return next;
    });

  const seat = async (table: Table, ids: string[]) => {
    const moving = ids.filter((id) => guestById.get(id)?.tableId !== table.id);
    if (moving.length === 0) return;
    setBusyTable(table.id);
    try {
      const { data } = await seatingApi.assignGuests(table.id, moving);
      const names = moving.map((id) => guestById.get(id)).filter(Boolean) as Guest[];
      toast.success(names.length === 1 ? `${guestName(names[0])} na ${table.name}.` : `${names.length} convidados na ${table.name}.`);
      // Sentar não é impedido, mas o casal fica a saber que juntou quem devia ficar separado
      for (const conflict of (data?.conflicts ?? []) as Array<{ guestA: string; guestB: string }>) {
        toast.warning(`${conflict.guestA} e ${conflict.guestB} ficaram juntos na ${table.name}, mas marcou que devem ficar separados.`);
      }
      setSelected(new Set());
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível sentar.'));
    } finally {
      setBusyTable(null);
      refresh();
    }
  };

  const unseat = async (ids: string[]) => {
    try {
      await Promise.all(ids.map((id) => seatingApi.unassignGuest(id)));
      setSelected(new Set());
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível tirar da mesa.'));
    } finally {
      refresh();
    }
  };

  const deleteTable = async (table: Table) => {
    try {
      await seatingApi.deleteTable(table.id);
      toast.success(`${table.name} removida. ${table.guests.length > 0 ? 'Os convidados voltaram a "Por sentar".' : ''}`);
      setEditing(null);
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível remover a mesa.'));
    } finally {
      refresh();
    }
  };

  /** Arrastar um convidado selecionado leva toda a seleção. */
  const startDrag = (event: React.DragEvent, guest: Guest) => {
    const ids = selected.has(guest.id) ? [...selected] : [guest.id];
    event.dataTransfer.setData(DRAG_TYPE, JSON.stringify(ids));
    event.dataTransfer.effectAllowed = 'move';
    setDragSeats(seatsTaken(ids.map((id) => guestById.get(id)!).filter(Boolean)));
  };
  const readDrag = (event: React.DragEvent): string[] => {
    try {
      return JSON.parse(event.dataTransfer.getData(DRAG_TYPE) || '[]');
    } catch {
      return [];
    }
  };

  if (loadingWedding || isLoading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-ink-soft" aria-label="A carregar" />
      </div>
    );
  }
  if (!wedding) {
    return <p className="rounded-[1.5rem] border border-hairline/70 bg-white p-10 text-center text-ink-soft shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)]">Configure primeiro o seu evento.</p>;
  }

  return (
    <div className="space-y-6 pb-24">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl leading-tight sm:text-4xl">Mesas</h1>
          <p className="mt-1 text-ink-soft">
            Arraste os convidados para as mesas, ou toque num convidado e depois na mesa.
          </p>
        </div>
        <div className="flex flex-col gap-2 min-[420px]:flex-row min-[420px]:flex-wrap sm:justify-end">
          <Button variant="outline" className="w-full min-[420px]:w-auto" onClick={() => setAutoOpen(true)} disabled={tables.length === 0 || unseated.length === 0}>
            <Sparkles className="mr-2 h-4 w-4" />
            Distribuir automaticamente
          </Button>
          <Button variant="outline" className="w-full min-[420px]:w-auto" onClick={() => setOptimizeOpen(true)} disabled={tables.length === 0}>
            <Wand2 className="mr-2 h-4 w-4" />
            Organizar com regras
          </Button>
          <Button className="w-full min-[420px]:w-auto" onClick={() => setAddOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Adicionar mesas
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Lugares ocupados" value={`${occupied} / ${capacity}`} bar={capacity ? occupied / capacity : 0} />
        <Stat label="Por sentar" value={String(seatsTaken(unseated))} hint={`${confirmedUnseated.length} já confirmaram`} />
        <Stat
          label={seatsMissing > 0 ? 'Faltam lugares' : 'Lugares livres'}
          value={String(seatsMissing > 0 ? seatsMissing : freeSeats)}
          hint={seatsMissing > 0 ? `cerca de ${suggestedTables} ${suggestedTables === 1 ? 'mesa' : 'mesas'} de 8` : `para ${peopleComing} pessoas esperadas`}
          tone={seatsMissing > 0 ? 'warn' : 'ok'}
        />
      </div>

      <AffinityPanel weddingId={wedding.id} guests={guests} onChanged={refresh} />

      <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        {/* Por sentar */}
        <aside
          className="rounded-[1.5rem] border border-hairline/70 bg-white lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:overflow-hidden shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)]"
          onDragOver={(e) => e.dataTransfer.types.includes(DRAG_TYPE) && e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            setDragSeats(null);
            const ids = readDrag(e).filter((id) => guestById.get(id)?.tableId);
            if (ids.length) unseat(ids);
          }}
          aria-label="Convidados por sentar"
        >
          <div className="space-y-3 border-b border-hairline p-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-medium">Por sentar</h2>
              <span className="text-sm text-ink-soft">{unseated.length}</span>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Procurar"
                aria-label="Procurar convidados por sentar"
                className="h-11 w-full rounded-xl border border-hairline/80 bg-paper/50 pl-9 pr-3 text-base sm:h-9 sm:text-sm focus:bg-white focus:outline-none focus:ring-4 focus:ring-blush focus:border-brand/40"
              />
            </div>
            <label className="flex min-h-[2.5rem] items-center gap-2 text-sm text-ink-soft sm:min-h-0">
              <input type="checkbox" checked={onlyConfirmed} onChange={(e) => setOnlyConfirmed(e.target.checked)} className="h-5 w-5 accent-[#A83A5A] sm:h-auto sm:w-auto" />
              Só quem confirmou
            </label>
          </div>

          <div className="max-h-[50vh] overflow-y-auto p-2 lg:max-h-[calc(100vh-17rem)]">
            {comingGuests.length === 0 ? (
              <div className="px-3 py-8 text-center text-sm text-ink-soft">
                <p>Ainda não há convidados.</p>
                <Link href="/dashboard/guests" className="mt-2 inline-block font-medium text-brand underline underline-offset-4">
                  Adicionar convidados
                </Link>
              </div>
            ) : unseated.length === 0 ? (
              <div className="px-3 py-8 text-center text-sm">
                <Check className="mx-auto h-8 w-8 text-sage" aria-hidden />
                <p className="mt-2 font-medium">Toda a gente tem lugar.</p>
              </div>
            ) : groups.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-ink-soft">Ninguém corresponde à pesquisa.</p>
            ) : (
              groups.map(([group, members]) => {
                const ids = members.map((m) => m.id);
                const allOn = ids.every((id) => selected.has(id));
                return (
                  <div key={group} className="mb-2">
                    <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                      <span className="min-w-0 truncate text-xs font-semibold uppercase tracking-wide text-ink-soft">
                        {group} <span className="font-normal">· {seatsTaken(members)} lug.</span>
                      </span>
                      {members.length > 1 && (
                        <button onClick={() => toggle(ids)} className="shrink-0 py-2 text-xs font-medium text-brand hover:underline sm:py-0">
                          {allOn ? 'Desmarcar' : 'Escolher grupo'}
                        </button>
                      )}
                    </div>
                    <ul className="space-y-1">
                      {members.map((guest) => (
                        <li key={guest.id}>
                          <GuestChip
                            guest={guest}
                            selected={selected.has(guest.id)}
                            onClick={() => toggle([guest.id])}
                            onDragStart={(e) => startDrag(e, guest)}
                            onDragEnd={() => setDragSeats(null)}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Mesas */}
        <section aria-label="Mesas">
          {tables.length === 0 ? (
            <div className="rounded-[1.5rem] border border-hairline/70 border-dashed bg-white px-6 py-14 text-center shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)]">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blush text-brand">
                <Table2 className="h-6 w-6 text-brand" aria-hidden />
              </div>
              <h2 className="mt-4 font-display text-2xl">Crie as mesas do salão</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
                Crie várias de uma vez, com o mesmo número de lugares. Para {peopleComing} {peopleComing === 1 ? 'pessoa' : 'pessoas'} precisa de cerca
                de {Math.max(1, Math.ceil(peopleComing / 8))} mesas de 8.
              </p>
              <Button className="mt-6" onClick={() => setAddOpen(true)}>
                <Plus className="mr-2 h-4 w-4" /> Adicionar mesas
              </Button>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {tables.map((table) => (
                <TableCard
                  key={table.id}
                  table={table}
                  busy={busyTable === table.id}
                  conflict={conflictTables.has(table.id)}
                  selected={selected}
                  selectedSeats={selectedSeats}
                  dragSeats={dragSeats}
                  onSeatHere={() => seat(table, [...selected])}
                  onDropIds={(ids) => {
                    setDragSeats(null);
                    seat(table, ids);
                  }}
                  readDrag={readDrag}
                  onEdit={() => setEditing(table)}
                  onToggleGuest={(id) => toggle([id])}
                  onUnseat={(id) => unseat([id])}
                  onDragGuest={startDrag}
                  onDragEnd={() => setDragSeats(null)}
                />
              ))}
            </ul>
          )}
        </section>
      </div>

      {selected.size > 0 && (
        <div
          className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-3 sm:px-4 lg:bottom-4"
          role="status"
          aria-live="polite"
        >
          <div className="flex w-full max-w-xl flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-ink px-3 py-3 text-sm text-white shadow-2xl sm:flex-nowrap sm:px-4">
            <Users className="h-4 w-4 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">
              {selected.size} {selected.size === 1 ? 'convidado' : 'convidados'} ({selectedSeats} {selectedSeats === 1 ? 'lugar' : 'lugares'}).
              Toque numa mesa para os sentar.
            </span>
            {selectedGuests.some((g) => g.tableId) && (
              <Button size="sm" variant="ghost" className="order-last w-full bg-white/5 text-white hover:bg-white/10 hover:text-white sm:order-none sm:w-auto sm:bg-transparent" onClick={() => unseat(selectedGuests.filter((g) => g.tableId).map((g) => g.id))}>
                Tirar da mesa
              </Button>
            )}
            <button onClick={() => setSelected(new Set())} aria-label="Limpar seleção" className="shrink-0 rounded-lg p-2 hover:bg-white/10 sm:p-1">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <AddTablesDialog open={addOpen} onOpenChange={setAddOpen} weddingId={wedding.id} suggestedCount={suggestedTables || (tables.length ? 1 : Math.ceil(peopleComing / 8))} onSaved={refresh} />
      <AutoAssignDialog
        open={autoOpen}
        onOpenChange={setAutoOpen}
        weddingId={wedding.id}
        confirmedUnseated={confirmedUnseated.length}
        allUnseated={unseated.length}
        freeSeats={freeSeats}
        onDone={refresh}
      />
      <OptimizeDialog open={optimizeOpen} onOpenChange={setOptimizeOpen} weddingId={wedding.id} onApplied={refresh} />
      <EditTableDialog table={editing} onOpenChange={(open) => !open && setEditing(null)} onSaved={refresh} onDelete={(t) => setDeleting(t)} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Remover ${deleting?.name}?`}
        description={deleting?.guests.length ? `Os ${deleting.guests.length} convidados desta mesa voltam a ficar por sentar.` : 'A mesa está vazia.'}
        confirmLabel="Remover mesa"
        onConfirm={() => (deleting ? deleteTable(deleting) : undefined)}
      />
    </div>
  );
}

function Stat({ label, value, hint, bar, tone }: { label: string; value: string; hint?: string; bar?: number; tone?: 'ok' | 'warn' }) {
  return (
    <div className={`min-w-0 rounded-2xl border bg-white px-3 py-3 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] last:col-span-2 sm:px-4 sm:last:col-span-1 ${tone === 'warn' ? 'border-amber-300' : 'border-hairline'}`}>
      <p className="text-xs font-medium text-ink-soft">{label}</p>
      <p className={`mt-1 font-display text-2xl leading-none sm:text-3xl ${tone === 'warn' ? 'text-amber-700' : 'text-ink'}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
      {bar !== undefined && (
        <div className="mt-2 h-1.5 rounded-full bg-paper" aria-hidden>
          <div className="h-1.5 rounded-full bg-sage transition-all" style={{ width: `${Math.min(bar, 1) * 100}%` }} />
        </div>
      )}
    </div>
  );
}

function GuestChip({
  guest,
  selected,
  compact = false,
  onClick,
  onDragStart,
  onDragEnd,
  trailing,
}: {
  guest: Guest;
  selected: boolean;
  compact?: boolean;
  onClick: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  trailing?: React.ReactNode;
}) {
  const rsvp = RSVP[guest.rsvpStatus];
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`group flex cursor-grab items-center gap-2 rounded-full border px-2 py-2 transition-colors sm:py-1.5 active:cursor-grabbing ${
        selected ? 'border-brand bg-brand/10' : 'border-transparent hover:border-hairline hover:bg-paper'
      }`}
    >
      <button type="button" onClick={onClick} aria-pressed={selected} className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        <span
          className={`flex shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
            compact ? 'h-6 w-6' : 'h-7 w-7'
          } ${selected ? 'bg-brand text-white' : 'bg-blush text-brand'}`}
          aria-hidden
        >
          {selected ? <Check className="h-3.5 w-3.5" /> : initials(guest)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm">{guestName(guest)}</span>
          {!compact && (guest.plusOne || guest.rsvpStatus !== 'ACCEPTED') && (
            <span className="block truncate text-[11px] text-ink-soft">
              {[guest.plusOne ? '+1 acompanhante' : null, guest.rsvpStatus !== 'ACCEPTED' ? rsvp.label : null].filter(Boolean).join(' · ')}
            </span>
          )}
        </span>
        {compact && guest.plusOne && <span className="shrink-0 text-[11px] text-ink-soft">+1</span>}
      </button>
      {trailing}
    </div>
  );
}

function TableCard({
  table,
  busy,
  conflict,
  selected,
  selectedSeats,
  dragSeats,
  onSeatHere,
  onDropIds,
  readDrag,
  onEdit,
  onToggleGuest,
  onUnseat,
  onDragGuest,
  onDragEnd,
}: {
  table: Table;
  busy: boolean;
  /** Há nesta mesa duas pessoas marcadas como "separados". */
  conflict: boolean;
  selected: Set<string>;
  selectedSeats: number;
  dragSeats: number | null;
  onSeatHere: () => void;
  onDropIds: (ids: string[]) => void;
  readDrag: (e: React.DragEvent) => string[];
  onEdit: () => void;
  onToggleGuest: (id: string) => void;
  onUnseat: (id: string) => void;
  onDragGuest: (e: React.DragEvent, guest: Guest) => void;
  onDragEnd: () => void;
}) {
  const [over, setOver] = useState(false);
  const taken = seatsTaken(table.guests);
  const free = table.capacity - taken;
  // Quem já está nesta mesa não precisa de lugar novo
  const alreadyHere = seatsTaken(table.guests.filter((g) => selected.has(g.id)));
  const needed = selectedSeats - alreadyHere;
  const fitsSelection = needed > 0 && needed <= free;
  const full = free <= 0;

  const highlight = dragSeats !== null ? (dragSeats <= free ? 'fits' : 'full') : selected.size > 0 && needed > 0 ? (fitsSelection ? 'fits' : 'full') : null;

  return (
    <li
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes(DRAG_TYPE)) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setOver(false);
        onDropIds(readDrag(e));
      }}
      className={`relative flex min-w-0 flex-col rounded-[1.5rem] border bg-white p-4 sm:p-5 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] transition-all ${
        over ? (highlight === 'fits' ? 'border-sage ring-2 ring-sage/40' : 'border-rose-400 ring-2 ring-blush-deep/60') : 'border-hairline'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-medium">{table.name}</h3>
          <p className={`text-xs ${full ? 'text-rose-700' : 'text-ink-soft'}`}>
            {full ? 'Cheia' : `${free} ${free === 1 ? 'lugar livre' : 'lugares livres'}`}
          </p>
          {conflict && (
            <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-800">
              <AlertTriangle className="h-3 w-3" aria-hidden /> Regra quebrada
            </p>
          )}
        </div>
        <Button size="sm" variant="ghost" className="h-10 w-10 shrink-0 px-0 sm:h-8 sm:w-auto sm:px-2" onClick={onEdit} aria-label={`Editar ${table.name}`}>
          <Pencil className="h-4 w-4" />
        </Button>
      </div>

      <div className="my-3 flex justify-center overflow-hidden">
        <TableVisual table={table} highlight={highlight} />
      </div>

      {table.guests.length > 0 ? (
        <ul className="space-y-0.5">
          {(table.guests as Guest[]).map((guest) => (
            <li key={guest.id}>
              <GuestChip
                compact
                guest={guest}
                selected={selected.has(guest.id)}
                onClick={() => onToggleGuest(guest.id)}
                onDragStart={(e) => onDragGuest(e, guest)}
                onDragEnd={onDragEnd}
                trailing={
                  <button
                    onClick={() => onUnseat(guest.id)}
                    aria-label={`Tirar ${guestName(guest)} da ${table.name}`}
                    className="shrink-0 rounded p-2 text-ink-soft opacity-60 hover:bg-white hover:text-rose-700 group-hover:opacity-100 sm:p-1"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-blush-deep py-3 text-center text-xs text-ink-soft">Arraste convidados para aqui</p>
      )}

      {selected.size > 0 && needed > 0 && (
        <Button size="sm" className="mt-3" disabled={!fitsSelection || busy} onClick={onSeatHere} variant={fitsSelection ? 'default' : 'outline'}>
          {busy ? 'A sentar...' : fitsSelection ? `Sentar aqui (${needed} ${needed === 1 ? 'lugar' : 'lugares'})` : `Não cabe (${free} livres)`}
        </Button>
      )}
    </li>
  );
}
