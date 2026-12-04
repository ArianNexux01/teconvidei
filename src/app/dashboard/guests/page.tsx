'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  Loader2, Mail, MoreHorizontal, Pencil, Plus, Printer, Search, Send, Table2, Trash2, UserPlus, Users, X,
} from 'lucide-react';
import { guestsApi, seatingApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { useGuests, useInvitations, useMyWedding, useRefreshEventData, useTables } from '@/hooks/use-event-data';
import {
  Guest, INVITE, InviteState, RSVP, RsvpStatus, Table, formatDate, guestName, initials, inviteState, seatsTaken,
} from '@/lib/guests';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { GuestSheet, TableOptions } from '@/components/guests/guest-sheet';
import { BulkAddDialog } from '@/components/guests/bulk-add-dialog';
import { SendInvitesDialog } from '@/components/guests/send-invites-dialog';
import { SeatPickerDialog } from '@/components/guests/seat-picker-dialog';

type Filter = 'todos' | 'por-convidar' | 'aguardam' | 'confirmaram' | 'nao-vem' | 'sem-mesa';

const FILTERS: { id: Filter; label: string; test: (g: Guest, state: InviteState) => boolean }[] = [
  { id: 'todos', label: 'Todos', test: () => true },
  { id: 'por-convidar', label: 'Por convidar', test: (_, s) => s === 'not_invited' || s === 'no_contact' },
  {
    id: 'aguardam',
    label: 'Aguardam resposta',
    test: (g, s) => (s === 'sent' || s === 'sending') && (g.rsvpStatus === 'PENDING' || g.rsvpStatus === 'MAYBE'),
  },
  { id: 'confirmaram', label: 'Confirmaram', test: (g) => g.rsvpStatus === 'ACCEPTED' },
  { id: 'nao-vem', label: 'Não vêm', test: (g) => g.rsvpStatus === 'DECLINED' },
  { id: 'sem-mesa', label: 'Sem mesa', test: (g) => g.rsvpStatus !== 'DECLINED' && !g.tableId },
];

const inlineSelect =
  'w-full max-w-[11rem] truncate rounded-xl border border-transparent bg-transparent px-2 text-sm text-ink hover:border-hairline/80 focus:border-hairline/80 focus:outline-none focus:ring-4 focus:ring-blush focus:border-brand/40';

export default function GuestsPage() {
  return (
    <Suspense>
      <GuestsAndInvitations />
    </Suspense>
  );
}

function GuestsAndInvitations() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const refresh = useRefreshEventData();

  const { data: wedding, isLoading: loadingWedding } = useMyWedding();
  const { data: guests = [], isLoading } = useGuests(wedding?.id);
  const { data: tables = [] } = useTables(wedding?.id);
  const { data: invitations = [] } = useInvitations(wedding?.id);

  const filter = (searchParams.get('filtro') as Filter) || 'todos';
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Guest | null>(null);
  const [bulkAddOpen, setBulkAddOpen] = useState(false);
  const [sendTo, setSendTo] = useState<Guest[] | null>(null);
  const [seatPickerOpen, setSeatPickerOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Guest[] | null>(null);

  const setFilter = (next: Filter) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'todos') params.delete('filtro');
    else params.set('filtro', next);
    router.replace(`${pathname}${params.toString() ? `?${params}` : ''}`, { scroll: false });
    setSelected(new Set());
  };

  const sendingIds = useMemo(
    () => new Set(invitations.filter((inv) => inv.status === 'SENDING').flatMap((inv) => inv.guests.map((g) => g.id))),
    [invitations],
  );
  const states = useMemo(() => new Map(guests.map((g) => [g.id, inviteState(g, sendingIds)])), [guests, sendingIds]);
  const groups = useMemo(
    () => [...new Set(guests.map((g) => g.familyGroup?.trim()).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b)),
    [guests],
  );
  const tableById = useMemo(() => new Map(tables.map((t) => [t.id, t])), [tables]);

  const counts = useMemo(() => {
    const result = {} as Record<Filter, number>;
    for (const f of FILTERS) result[f.id] = guests.filter((g) => f.test(g, states.get(g.id)!)).length;
    return result;
  }, [guests, states]);

  const visible = useMemo(() => {
    const active = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];
    const term = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (!active.test(g, states.get(g.id)!)) return false;
      if (!term) return true;
      return [guestName(g), g.email, g.phone, g.familyGroup].some((v) => v?.toLowerCase().includes(term));
    });
  }, [guests, states, filter, search]);

  const selectedGuests = guests.filter((g) => selected.has(g.id));
  const allVisibleSelected = visible.length > 0 && visible.every((g) => selected.has(g.id));

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelected(allVisibleSelected ? new Set() : new Set(visible.map((g) => g.id)));

  const openNew = () => {
    setEditing(null);
    setSheetOpen(true);
  };
  const openEdit = (guest: Guest) => {
    setEditing(guest);
    setSheetOpen(true);
  };

  const run = async (action: () => Promise<unknown>, success: string, fallback: string) => {
    try {
      await action();
      toast.success(success);
    } catch (e) {
      toast.error(apiErrorMessage(e, fallback));
    } finally {
      refresh();
    }
  };

  const changeTable = (guest: Guest, tableId: string) =>
    run(
      () => (tableId ? seatingApi.assignGuest(guest.id, tableId) : seatingApi.unassignGuest(guest.id)),
      tableId ? `${guestName(guest)} sentado na ${tableById.get(tableId)?.name}.` : `${guestName(guest)} ficou sem mesa.`,
      'Não foi possível mudar a mesa.',
    );

  const changeRsvp = (guest: Guest, rsvpStatus: RsvpStatus) =>
    run(() => guestsApi.update(guest.id, { rsvpStatus }), 'Resposta atualizada.', 'Não foi possível atualizar a resposta.');

  const seatSelected = (tableId: string) => {
    setSeatPickerOpen(false);
    run(
      () => seatingApi.assignGuests(tableId, [...selected]),
      `${selected.size} ${selected.size === 1 ? 'convidado sentado' : 'convidados sentados'} na ${tableById.get(tableId)?.name}.`,
      'Não foi possível sentar os convidados.',
    ).then(() => setSelected(new Set()));
  };

  const deleteGuests = async (list: Guest[]) => {
    try {
      if (list.length === 1) await guestsApi.delete(list[0].id);
      else await guestsApi.deleteMany(wedding.id, list.map((g) => g.id));
      toast.success(list.length === 1 ? `${guestName(list[0])} foi removido.` : `${list.length} convidados removidos.`);
      setSelected(new Set());
      setSheetOpen(false);
    } catch (e) {
      toast.error(apiErrorMessage(e, 'Não foi possível remover.'));
    } finally {
      refresh();
    }
  };

  if (loadingWedding) return <PageSpinner />;
  if (!wedding) return <NoEvent />;

  const people = guests.filter((g) => g.rsvpStatus !== 'DECLINED').reduce((sum, g) => sum + (g.plusOne ? 2 : 1), 0);

  return (
    <div className="space-y-6 pb-24">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl leading-tight sm:text-4xl">Convidados e convites</h1>
          <p className="mt-1 text-ink-soft">
            {guests.length === 0
              ? 'Junte a lista, envie os convites e acompanhe as respostas, tudo aqui.'
              : `${guests.length} ${guests.length === 1 ? 'convidado' : 'convidados'}, ${people} ${people === 1 ? 'pessoa esperada' : 'pessoas esperadas'} com acompanhantes.`}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2 sm:flex sm:flex-wrap">
          <Button variant="outline" className="w-full sm:w-auto" onClick={() => setBulkAddOpen(true)}>
            <Users className="mr-2 h-4 w-4" />
            Adicionar vários
          </Button>
          <Button className="w-full sm:w-auto" onClick={openNew}>
            <Plus className="mr-2 h-4 w-4" />
            Adicionar convidado
          </Button>
        </div>
      </header>

      <SendStatus invitations={invitations} />

      {guests.length > 0 && (
        <Funnel
          counts={counts}
          total={guests.length}
          active={filter}
          onSelect={setFilter}
          onInviteAll={() => setSendTo(guests.filter((g) => states.get(g.id) === 'not_invited'))}
        />
      )}

      {isLoading ? (
        <PageSpinner />
      ) : guests.length === 0 ? (
        <EmptyList onAdd={openNew} onBulk={() => setBulkAddOpen(true)} />
      ) : (
        <section className="rounded-[1.5rem] border border-hairline/70 bg-white shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)]">
          <div className="flex flex-col gap-3 border-b border-hairline p-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Procurar por nome, contacto ou grupo"
                aria-label="Procurar convidados"
                className="h-11 w-full rounded-full border border-hairline/80 bg-paper/50 pl-10 pr-3 text-base sm:text-sm focus:bg-white focus:outline-none focus:ring-4 focus:ring-blush focus:border-brand/40"
              />
            </div>
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:hidden" role="tablist" aria-label="Filtrar">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  role="tab"
                  aria-selected={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium ${
                    filter === f.id ? 'bg-ink text-white' : 'bg-paper text-ink-soft'
                  }`}
                >
                  {f.label} {counts[f.id]}
                </button>
              ))}
            </div>
          </div>

          <div
            className="hidden grid-cols-[2rem_minmax(0,2.2fr)_minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_5.5rem] items-center gap-3 border-b border-hairline px-4 py-2 text-xs font-medium uppercase tracking-wide text-ink-soft lg:grid"
            role="row"
          >
            <input
              type="checkbox"
              aria-label="Selecionar todos os visíveis"
              checked={allVisibleSelected}
              onChange={toggleAll}
              className="h-4 w-4 accent-[#A83A5A]"
            />
            <span>Convidado</span>
            <span>Contacto</span>
            <span>Convite</span>
            <span>Resposta</span>
            <span>Mesa</span>
            <span className="sr-only">Ações</span>
          </div>

          {visible.length === 0 ? (
            <p className="px-4 py-12 text-center text-sm text-ink-soft">Nenhum convidado corresponde a este filtro.</p>
          ) : (
            <ul className="divide-y divide-hairline">
              {visible.map((guest) => (
                <GuestRow
                  key={guest.id}
                  guest={guest}
                  state={states.get(guest.id)!}
                  table={guest.tableId ? tableById.get(guest.tableId) : undefined}
                  tables={tables}
                  selected={selected.has(guest.id)}
                  onToggle={() => toggle(guest.id)}
                  onEdit={() => openEdit(guest)}
                  onSend={() => setSendTo([guest])}
                  onDelete={() => setToDelete([guest])}
                  onTable={(tableId) => changeTable(guest, tableId)}
                  onRsvp={(status) => changeRsvp(guest, status)}
                />
              ))}
            </ul>
          )}
        </section>
      )}

      {selected.size > 0 && (
        <BulkBar
          count={selected.size}
          onClear={() => setSelected(new Set())}
          onSend={() => setSendTo(selectedGuests)}
          onSeat={() => setSeatPickerOpen(true)}
          onPrint={() => {
            // A seleção segue para a encomenda de convites impressos
            try {
              sessionStorage.setItem('tc_print_selection', JSON.stringify(selectedGuests.map((g) => g.id)));
            } catch {
              // ignora
            }
            router.push('/dashboard/convites-impressos');
          }}
          onDelete={() => setToDelete(selectedGuests)}
        />
      )}

      <GuestSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        weddingId={wedding.id}
        guest={editing}
        tables={tables}
        groups={groups}
        onSaved={refresh}
        onDelete={(guest) => setToDelete([guest])}
      />
      <BulkAddDialog open={bulkAddOpen} onOpenChange={setBulkAddOpen} weddingId={wedding.id} groups={groups} onSaved={refresh} />
      <SendInvitesDialog
        guests={sendTo}
        weddingId={wedding.id}
        onOpenChange={(open) => !open && setSendTo(null)}
        onSent={() => {
          setSelected(new Set());
          refresh();
        }}
      />
      <SeatPickerDialog
        open={seatPickerOpen}
        onOpenChange={setSeatPickerOpen}
        tables={tables}
        seatsNeeded={seatsTaken(selectedGuests)}
        guestIds={[...selected]}
        onPick={seatSelected}
      />
      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={toDelete?.length === 1 ? `Remover ${guestName(toDelete[0])}?` : `Remover ${toDelete?.length} convidados?`}
        description="Saem da lista, das mesas e deixam de poder usar o convite. Não é possível desfazer."
        confirmLabel="Remover"
        onConfirm={() => (toDelete ? deleteGuests(toDelete) : undefined)}
      />
    </div>
  );
}

/** Etapas da lista, da esquerda para a direita: convidar, esperar, confirmar, sentar. Cada uma filtra a lista. */
function Funnel({
  counts,
  total,
  active,
  onSelect,
  onInviteAll,
}: {
  counts: Record<Filter, number>;
  total: number;
  active: Filter;
  onSelect: (filter: Filter) => void;
  onInviteAll: () => void;
}) {
  const steps: { id: Filter; label: string; hint: string; tone: string }[] = [
    { id: 'todos', label: 'Na lista', hint: 'convidados', tone: 'text-ink' },
    { id: 'por-convidar', label: 'Por convidar', hint: 'ainda sem convite', tone: 'text-brand' },
    { id: 'aguardam', label: 'Aguardam', hint: 'convidados sem resposta', tone: 'text-amber-700' },
    { id: 'confirmaram', label: 'Confirmaram', hint: 'vêm ao evento', tone: 'text-emerald-700' },
    { id: 'nao-vem', label: 'Não vêm', hint: 'recusaram', tone: 'text-rose-700' },
    { id: 'sem-mesa', label: 'Sem mesa', hint: 'por sentar', tone: 'text-ink-soft' },
  ];
  const notInvited = counts['por-convidar'];

  return (
    <div className="space-y-3">
      <div className="hidden grid-cols-3 gap-2 sm:grid lg:grid-cols-6" role="tablist" aria-label="Filtrar por etapa">
        {steps.map((step) => (
          <button
            key={step.id}
            role="tab"
            aria-selected={active === step.id}
            onClick={() => onSelect(step.id)}
            className={`rounded-2xl border bg-white px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
              active === step.id ? 'border-ink shadow-sm' : 'border-hairline hover:border-ink-soft'
            }`}
          >
            <span className="block text-xs font-medium text-ink-soft">{step.label}</span>
            <span className={`mt-1 block font-display text-3xl leading-none ${step.tone}`}>{counts[step.id]}</span>
            <span className="mt-1 block text-[11px] text-ink-soft">
              {step.id === 'todos' ? step.hint : `${total ? Math.round((counts[step.id] / total) * 100) : 0}% · ${step.hint}`}
            </span>
          </button>
        ))}
      </div>

      {notInvited > 0 && (
        <div className="flex flex-col gap-3 rounded-[1.5rem] border border-blush-deep/60 bg-gradient-to-r from-blush to-blush-soft px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 text-sm">
            <span className="font-semibold">{notInvited}</span> {notInvited === 1 ? 'convidado ainda não recebeu' : 'convidados ainda não receberam'} o
            convite.
          </p>
          <Button size="sm" className="w-full sm:w-auto" onClick={onInviteAll}>
            <Send className="mr-2 h-4 w-4" />
            Enviar a todos por convidar
          </Button>
        </div>
      )}
    </div>
  );
}

function Pill({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${className}`}>
      {children}
    </span>
  );
}

function GuestRow({
  guest,
  state,
  table,
  tables,
  selected,
  onToggle,
  onEdit,
  onSend,
  onDelete,
  onTable,
  onRsvp,
}: {
  guest: Guest;
  state: InviteState;
  table?: Table;
  tables: Table[];
  selected: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onSend: () => void;
  onDelete: () => void;
  onTable: (tableId: string) => void;
  onRsvp: (status: RsvpStatus) => void;
}) {
  const name = guestName(guest);
  const invite = INVITE[state];
  const canSend = state === 'not_invited' || state === 'sent';
  const details = [
    guest.familyGroup,
    guest.plusOne ? `+ ${guest.plusOneName || 'acompanhante'}` : null,
    guest.guestType === 'CHILD' ? 'criança' : guest.guestType === 'INFANT' ? 'bebé' : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <li
      className={`grid grid-cols-[2rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 px-4 py-3 transition-colors lg:grid-cols-[2rem_minmax(0,2.2fr)_minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_5.5rem] lg:items-center ${
        selected ? 'bg-brand/5' : 'hover:bg-paper/60'
      }`}
    >
      <input
        type="checkbox"
        aria-label={`Selecionar ${name}`}
        checked={selected}
        onChange={onToggle}
        className="mt-2.5 h-5 w-5 accent-[#A83A5A] lg:mt-0 lg:h-4 lg:w-4"
      />

      <button type="button" onClick={onEdit} className="flex min-w-0 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blush text-xs font-semibold text-ink" aria-hidden>
          {initials(guest)}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium text-ink">{name}</span>
          {details && <span className="block truncate text-xs text-ink-soft">{details}</span>}
        </span>
      </button>

      {/* Ações: no telemóvel ficam ao lado do nome, no computador na última coluna */}
      <div className="flex items-center justify-end gap-1 lg:order-last">
        {canSend && (
          <Button
            size="sm"
            variant="ghost"
            onClick={onSend}
            className="h-10 w-10 px-0 text-brand hover:bg-brand/10 hover:text-brand lg:h-8 lg:w-auto lg:px-2"
            title={state === 'sent' ? 'Reenviar convite' : 'Enviar convite'}
          >
            <Send className="h-4 w-4" />
            <span className="sr-only">{state === 'sent' ? 'Reenviar convite' : 'Enviar convite'}</span>
          </Button>
        )}
        <RowMenu onEdit={onEdit} onDelete={onDelete} name={name} />
      </div>

      <div className="col-span-2 col-start-2 min-w-0 text-sm text-ink-soft lg:col-span-1 lg:col-start-auto">
        {guest.phone || guest.email ? (
          <>
            {guest.phone && <span className="block truncate">{guest.phone}</span>}
            {guest.email && <span className="block truncate text-xs">{guest.email}</span>}
          </>
        ) : (
          <button type="button" onClick={onEdit} className="py-1 text-xs text-amber-800 underline underline-offset-2">
            Acrescentar contacto
          </button>
        )}
      </div>

      <div className="col-span-2 col-start-2 flex flex-wrap items-center gap-2 lg:contents">
        <div className="lg:min-w-0">
          <Pill className={invite.className}>
            {state === 'sending' && <Loader2 className="h-3 w-3 animate-spin" aria-hidden />}
            {state === 'sent' && <Mail className="h-3 w-3" aria-hidden />}
            {invite.label}
          </Pill>
          {state === 'sent' && guest.invitationSentAt && (
            <span className="ml-1 text-xs text-ink-soft lg:ml-0 lg:mt-0.5 lg:block">{formatDate(guest.invitationSentAt)}</span>
          )}
        </div>

        <div className="lg:min-w-0">
          <label className="sr-only" htmlFor={`rsvp-${guest.id}`}>
            Resposta de {name}
          </label>
          <select
            id={`rsvp-${guest.id}`}
            value={guest.rsvpStatus}
            onChange={(e) => onRsvp(e.target.value as RsvpStatus)}
            className={`${inlineSelect} h-9 w-auto rounded-full font-medium ring-1 ring-inset lg:h-7 ${RSVP[guest.rsvpStatus].className}`}
          >
            {(Object.keys(RSVP) as RsvpStatus[]).map((status) => (
              <option key={status} value={status}>
                {RSVP[status].label}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:min-w-0">
          <label className="sr-only" htmlFor={`table-${guest.id}`}>
            Mesa de {name}
          </label>
          <div className="flex min-w-0 items-center gap-1">
            <Table2 className={`h-4 w-4 shrink-0 ${table ? 'text-ink-soft' : 'text-ink-soft/60'}`} aria-hidden />
            <select
              id={`table-${guest.id}`}
              value={guest.tableId ?? ''}
              onChange={(e) => onTable(e.target.value)}
              disabled={tables.length === 0}
              className={`${inlineSelect} h-9 lg:h-8 ${table ? '' : 'text-ink-soft'}`}
              title={tables.length === 0 ? 'Crie mesas na página Mesas' : undefined}
            >
              <TableOptions tables={tables} guest={guest} seatsNeeded={guest.plusOne ? 2 : 1} />
            </select>
          </div>
        </div>
      </div>
    </li>
  );
}

function RowMenu({ onEdit, onDelete, name }: { onEdit: () => void; onDelete: () => void; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <Button size="sm" variant="ghost" className="h-10 w-10 px-0 lg:h-8 lg:w-auto lg:px-2" aria-label={`Mais ações para ${name}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <MoreHorizontal className="h-4 w-4" />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute right-0 z-20 mt-1 w-40 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-hairline/70 bg-white py-1.5 shadow-xl" role="menu">
            <button
              role="menuitem"
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-paper lg:py-2"
              onClick={() => {
                setOpen(false);
                onEdit();
              }}
            >
              <Pencil className="h-4 w-4" /> Editar
            </button>
            <button
              role="menuitem"
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-rose-700 hover:bg-blush-soft lg:py-2"
              onClick={() => {
                setOpen(false);
                onDelete();
              }}
            >
              <Trash2 className="h-4 w-4" /> Remover
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function BulkBar({
  count,
  onClear,
  onSend,
  onSeat,
  onPrint,
  onDelete,
}: {
  count: number;
  onClear: () => void;
  onSend: () => void;
  onSeat: () => void;
  onPrint: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-3 sm:px-4 lg:bottom-4"
      role="region"
      aria-label="Ações para os selecionados"
    >
      <div className="flex w-full max-w-2xl flex-wrap items-center gap-2 rounded-2xl bg-ink px-3 py-3 text-white shadow-2xl sm:px-4">
        <span className="mr-auto text-sm font-medium">
          {count} {count === 1 ? 'selecionado' : 'selecionados'}
        </span>
        <Button size="sm" variant="ghost" className="h-9 w-9 px-0 text-white hover:bg-white/10 hover:text-white sm:order-last" onClick={onClear} aria-label="Limpar seleção">
          <X className="h-4 w-4" />
        </Button>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <Button size="sm" className="bg-white text-ink hover:bg-white/90" onClick={onSend}>
            <Send className="mr-2 h-4 w-4" /> Enviar convite
          </Button>
          <Button size="sm" variant="ghost" className="bg-white/5 text-white hover:bg-white/10 hover:text-white sm:bg-transparent" onClick={onSeat}>
            <Table2 className="mr-2 h-4 w-4" /> Sentar
          </Button>
          <Button size="sm" variant="ghost" className="bg-white/5 text-white hover:bg-white/10 hover:text-white sm:bg-transparent" onClick={onPrint}>
            <Printer className="mr-2 h-4 w-4" /> Imprimir
          </Button>
          <Button size="sm" variant="ghost" className="bg-white/5 text-white hover:bg-white/10 hover:text-white sm:bg-transparent" onClick={onDelete}>
            <Trash2 className="mr-2 h-4 w-4" /> Remover
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Progresso dos envios em curso e o resultado do último, se correu mal. */
function SendStatus({ invitations }: { invitations: { id: string; status: string; sendTotal: number; sendSent: number; sendFailed: number; sendSkipped: number; sendError: string | null }[] }) {
  const [dismissed, setDismissed] = useState<string | null>(null);
  const sending = invitations.filter((inv) => inv.status === 'SENDING');

  if (sending.length > 0) {
    const total = sending.reduce((s, inv) => s + inv.sendTotal, 0);
    const done = sending.reduce((s, inv) => s + inv.sendSent + inv.sendFailed + inv.sendSkipped, 0);
    const sent = sending.reduce((s, inv) => s + inv.sendSent, 0);
    return (
      <div className="rounded-[1.5rem] border border-sky-200 bg-sky-50 px-4 py-3" role="status" aria-live="polite">
        <p className="flex items-start gap-2 text-sm text-sky-900">
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" aria-hidden />
          A enviar convites: {sent} de {total} enviados. Pode continuar a trabalhar.
        </p>
        <div className="mt-2 h-1.5 rounded-full bg-sky-100" aria-hidden>
          <div className="h-1.5 rounded-full bg-sky-500 transition-all" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
        </div>
      </div>
    );
  }

  const last = invitations[0];
  if (!last || last.id === dismissed || (!last.sendError && last.sendFailed === 0)) return null;

  return (
    <div role="alert" className="flex items-start justify-between gap-4 rounded-[1.5rem] border border-blush-deep/60 bg-blush-soft px-4 py-3 text-sm text-rose-900">
      <p className="min-w-0 break-words">
        {last.sendError ??
          `No último envio, ${last.sendFailed} ${last.sendFailed === 1 ? 'convite falhou' : 'convites falharam'} (${last.sendSent} enviados). Os que falharam continuam "Por convidar": pode tentar de novo.`}
      </p>
      <button onClick={() => setDismissed(last.id)} className="-m-2 shrink-0 p-2 text-rose-900/70 hover:text-rose-900" aria-label="Fechar aviso">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

function EmptyList({ onAdd, onBulk }: { onAdd: () => void; onBulk: () => void }) {
  return (
    <div className="rounded-[1.5rem] border border-hairline/70 border-dashed bg-white px-4 py-10 text-center sm:px-6 sm:py-14 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)]">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blush text-brand">
        <UserPlus className="h-6 w-6 text-brand" aria-hidden />
      </div>
      <h2 className="mt-4 font-display text-2xl">Comece a lista de convidados</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
        Adicione um a um ou cole a lista inteira de uma vez. Com o telemóvel ou o email de cada pessoa, o convite segue daqui
        mesmo.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <Button onClick={onAdd}>
          <Plus className="mr-2 h-4 w-4" /> Adicionar convidado
        </Button>
        <Button variant="outline" onClick={onBulk}>
          <Users className="mr-2 h-4 w-4" /> Colar uma lista
        </Button>
      </div>
    </div>
  );
}

function NoEvent() {
  return (
    <div className="rounded-[1.5rem] border border-hairline/70 bg-white px-6 py-14 text-center shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)]">
      <p className="text-ink-soft">Configure primeiro o seu evento para começar a lista de convidados.</p>
      <Button asChild className="mt-4">
        <Link href="/auth/register">Configurar o evento</Link>
      </Button>
    </div>
  );
}

function PageSpinner() {
  return (
    <div className="flex min-h-[300px] items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-ink-soft" aria-label="A carregar" />
    </div>
  );
}
