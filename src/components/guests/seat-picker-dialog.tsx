'use client';

import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Table, seatsTaken } from '@/lib/guests';

/** Escolher uma mesa para vários convidados: mostra os lugares livres e desativa as que não chegam. */
export function SeatPickerDialog({
  open,
  onOpenChange,
  tables,
  seatsNeeded,
  guestIds,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tables: Table[];
  seatsNeeded: number;
  guestIds: string[];
  onPick: (tableId: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Escolher mesa"
        description={`Precisa de ${seatsNeeded} ${seatsNeeded === 1 ? 'lugar' : 'lugares'} (os acompanhantes contam).`}
      >
        {tables.length === 0 ? (
          <p className="text-sm text-ink-soft">Ainda não há mesas. Crie-as na página Mesas.</p>
        ) : (
          <ul className="grid max-h-[60vh] gap-2 overflow-y-auto sm:grid-cols-2">
            {tables.map((table) => {
              // Quem já está nesta mesa não ocupa lugar novo
              const already = table.guests.filter((g) => guestIds.includes(g.id));
              const free = table.capacity - seatsTaken(table.guests);
              const fits = free + seatsTaken(already) >= seatsNeeded;
              return (
                <li key={table.id}>
                  <button
                    type="button"
                    disabled={!fits}
                    onClick={() => onPick(table.id)}
                    className="flex min-h-[3rem] w-full items-center justify-between gap-3 rounded-2xl border border-hairline/70 px-4 py-3 text-left transition-colors hover:border-brand hover:bg-brand/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-hairline disabled:hover:bg-transparent"
                  >
                    <span className="min-w-0 truncate font-medium">{table.name}</span>
                    <span className={`shrink-0 text-xs ${fits ? 'text-ink-soft' : 'text-rose-700'}`}>
                      {free <= 0 ? 'Cheia' : `${free} ${free === 1 ? 'livre' : 'livres'}`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
