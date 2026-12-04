'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { guestsApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { Dialog, SheetContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { GUEST_TYPES, Guest, RSVP, RsvpStatus, Table, guestName, seatsFor, seatsTaken, splitName } from '@/lib/guests';

const field =
  'mt-1 h-11 w-full rounded-xl border border-hairline/80 bg-white px-3 text-base text-ink sm:h-10 sm:text-sm placeholder:text-ink-soft/60 focus:outline-none focus:ring-4 focus:ring-blush focus:border-brand/40';
const labelClass = 'text-sm font-medium text-ink';

interface FormState {
  fullName: string;
  phone: string;
  email: string;
  familyGroup: string;
  guestType: Guest['guestType'];
  plusOne: boolean;
  plusOneName: string;
  tableId: string;
  rsvpStatus: RsvpStatus;
  dietaryRestrictions: string;
  notes: string;
}

const EMPTY: FormState = {
  fullName: '',
  phone: '',
  email: '',
  familyGroup: '',
  guestType: 'ADULT',
  plusOne: false,
  plusOneName: '',
  tableId: '',
  rsvpStatus: 'PENDING',
  dietaryRestrictions: '',
  notes: '',
};

function fromGuest(guest: Guest): FormState {
  return {
    fullName: guestName(guest),
    phone: guest.phone ?? '',
    email: guest.email ?? '',
    familyGroup: guest.familyGroup ?? '',
    guestType: guest.guestType,
    plusOne: guest.plusOne,
    plusOneName: guest.plusOneName ?? '',
    tableId: guest.tableId ?? '',
    rsvpStatus: guest.rsvpStatus,
    dietaryRestrictions: guest.dietaryRestrictions ?? '',
    notes: guest.notes ?? '',
  };
}

/** Opções de mesa com os lugares livres; mesas sem lugar ficam desativadas. */
export function TableOptions({ tables, guest, seatsNeeded }: { tables: Table[]; guest?: Guest | null; seatsNeeded: number }) {
  return (
    <>
      <option value="">Sem mesa</option>
      {tables.map((table) => {
        const others = table.guests.filter((g) => g.id !== guest?.id);
        const free = table.capacity - seatsTaken(others);
        const fits = free >= seatsNeeded;
        // A mesa atual mostra só o nome: é o que fica visível na lista, sem cortar
        if (table.id === guest?.tableId) {
          return (
            <option key={table.id} value={table.id}>
              {table.name}
            </option>
          );
        }
        return (
          <option key={table.id} value={table.id} disabled={!fits}>
            {table.name} · {fits ? `${free} ${free === 1 ? 'lugar livre' : 'lugares livres'}` : 'cheia'}
          </option>
        );
      })}
    </>
  );
}

/**
 * Adicionar ou editar um convidado sem sair da lista.
 * Em modo "adicionar" há "Guardar e adicionar outro" para registar vários seguidos.
 */
export function GuestSheet({
  open,
  onOpenChange,
  weddingId,
  guest,
  tables,
  groups,
  onSaved,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weddingId: string;
  guest: Guest | null;
  tables: Table[];
  groups: string[];
  onSaved: () => void;
  onDelete: (guest: Guest) => void;
}) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(guest ? fromGuest(guest) : EMPTY);
      setError(null);
    }
  }, [open, guest]);

  const set = (patch: Partial<FormState>) => setForm((current) => ({ ...current, ...patch }));

  const save = async (addAnother: boolean) => {
    const { firstName, lastName } = splitName(form.fullName);
    if (!firstName) {
      setError('Escreva o nome do convidado.');
      return;
    }

    setSaving(true);
    setError(null);
    const common = {
      firstName,
      lastName,
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      familyGroup: form.familyGroup.trim(),
      guestType: form.guestType,
      plusOne: form.plusOne,
      plusOneName: form.plusOne ? form.plusOneName.trim() || undefined : undefined,
      dietaryRestrictions: form.dietaryRestrictions.trim() || undefined,
      notes: form.notes.trim() || undefined,
    };

    try {
      if (guest) {
        await guestsApi.update(guest.id, {
          ...common,
          // Na edição, um campo apagado tem de ficar vazio (null), não "sem alteração"
          phone: common.phone ?? null,
          email: common.email ?? null,
          plusOneName: common.plusOneName ?? null,
          dietaryRestrictions: common.dietaryRestrictions ?? null,
          notes: common.notes ?? null,
          tableId: form.tableId || null,
          rsvpStatus: form.rsvpStatus,
        });
        toast.success('Convidado atualizado.');
      } else {
        await guestsApi.create({ ...common, weddingId, tableId: form.tableId || undefined });
        toast.success(`${firstName} foi adicionado.`);
      }
      onSaved();
      if (addAnother) {
        // Mantém o grupo e a mesa: quem adiciona seguido costuma adicionar a mesma família
        setForm({ ...EMPTY, familyGroup: form.familyGroup, tableId: form.tableId });
        document.getElementById('guest-fullName')?.focus();
      } else {
        onOpenChange(false);
      }
    } catch (e) {
      setError(apiErrorMessage(e, 'Não foi possível guardar. Tente novamente.'));
    } finally {
      setSaving(false);
    }
  };

  const seatsNeeded = seatsFor({ plusOne: form.plusOne });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <SheetContent
        title={guest ? 'Editar convidado' : 'Novo convidado'}
        description={guest ? guestName(guest) : 'Só o nome é obrigatório. O contacto serve para enviar o convite.'}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            {guest ? (
              <Button type="button" variant="ghost" className="text-rose-700 hover:bg-blush-soft hover:text-rose-800" onClick={() => onDelete(guest)}>
                Remover convidado
              </Button>
            ) : (
              <Button type="button" variant="outline" disabled={saving} onClick={() => save(true)}>
                Guardar e adicionar outro
              </Button>
            )}
            <Button type="submit" form="guest-form" disabled={saving}>
              {saving ? 'A guardar...' : guest ? 'Guardar alterações' : 'Adicionar convidado'}
            </Button>
          </div>
        }
      >
        <form
          id="guest-form"
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            save(false);
          }}
          noValidate
        >
          <div>
            <label htmlFor="guest-fullName" className={labelClass}>
              Nome completo
            </label>
            <input
              id="guest-fullName"
              className={field}
              value={form.fullName}
              onChange={(e) => set({ fullName: e.target.value })}
              placeholder="Ex.: Maria João Fernandes"
              autoComplete="off"
              autoFocus
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="guest-phone" className={labelClass}>
                Telemóvel
              </label>
              <input
                id="guest-phone"
                type="tel"
                inputMode="tel"
                className={field}
                value={form.phone}
                onChange={(e) => set({ phone: e.target.value })}
                placeholder="923 456 789"
              />
            </div>
            <div>
              <label htmlFor="guest-email" className={labelClass}>
                Email
              </label>
              <input
                id="guest-email"
                type="email"
                className={field}
                value={form.email}
                onChange={(e) => set({ email: e.target.value })}
                placeholder="nome@exemplo.com"
              />
            </div>
          </div>
          {!form.phone.trim() && !form.email.trim() && (
            <p className="-mt-3 text-xs text-amber-800">Sem telemóvel nem email não é possível enviar-lhe o convite.</p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="guest-group" className={labelClass}>
                Grupo ou família
              </label>
              <input
                id="guest-group"
                className={field}
                list="guest-groups"
                value={form.familyGroup}
                onChange={(e) => set({ familyGroup: e.target.value })}
                placeholder="Ex.: Família da noiva"
              />
              <datalist id="guest-groups">
                {groups.map((group) => (
                  <option key={group} value={group} />
                ))}
              </datalist>
              <p className="mt-1 text-xs text-ink-soft">Os grupos ficam juntos ao distribuir as mesas.</p>
            </div>
            <div>
              <label htmlFor="guest-type" className={labelClass}>
                Idade
              </label>
              <select
                id="guest-type"
                className={field}
                value={form.guestType}
                onChange={(e) => set({ guestType: e.target.value as Guest['guestType'] })}
              >
                {GUEST_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-hairline/70 bg-paper/40 p-4">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <span className="min-w-0">
                <span className="block text-sm font-medium">Leva acompanhante</span>
                <span className="block text-xs text-ink-soft">Ocupa mais um lugar na mesa.</span>
              </span>
              <input
                type="checkbox"
                className="h-5 w-5 shrink-0 accent-[#A83A5A]"
                checked={form.plusOne}
                onChange={(e) => set({ plusOne: e.target.checked })}
              />
            </label>
            {form.plusOne && (
              <input
                aria-label="Nome do acompanhante"
                className={`${field} mt-3`}
                value={form.plusOneName}
                onChange={(e) => set({ plusOneName: e.target.value })}
                placeholder="Nome do acompanhante (opcional)"
              />
            )}
          </div>

          <div className={`grid gap-4 ${guest ? 'sm:grid-cols-2' : ''}`}>
            <div>
              <label htmlFor="guest-table" className={labelClass}>
                Mesa
              </label>
              <select id="guest-table" className={field} value={form.tableId} onChange={(e) => set({ tableId: e.target.value })}>
                <TableOptions tables={tables} guest={guest} seatsNeeded={seatsNeeded} />
              </select>
              {tables.length === 0 && <p className="mt-1 text-xs text-ink-soft">Ainda não há mesas. Crie-as na página Mesas.</p>}
            </div>
            {guest && (
              <div>
                <label htmlFor="guest-rsvp" className={labelClass}>
                  Resposta
                </label>
                <select
                  id="guest-rsvp"
                  className={field}
                  value={form.rsvpStatus}
                  onChange={(e) => set({ rsvpStatus: e.target.value as RsvpStatus })}
                >
                  {(Object.keys(RSVP) as RsvpStatus[]).map((status) => (
                    <option key={status} value={status}>
                      {RSVP[status].label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-ink-soft">Use quando a resposta chega por telefone ou pessoalmente.</p>
              </div>
            )}
          </div>

          <details className="group rounded-2xl border border-hairline/70">
            <summary className="cursor-pointer list-none px-4 py-3.5 text-sm sm:py-3 font-medium marker:hidden">
              Alimentação e notas <span className="text-ink-soft">(opcional)</span>
            </summary>
            <div className="space-y-4 border-t border-hairline px-4 py-4">
              <div>
                <label htmlFor="guest-diet" className={labelClass}>
                  Restrições alimentares ou alergias
                </label>
                <input
                  id="guest-diet"
                  className={field}
                  value={form.dietaryRestrictions}
                  onChange={(e) => set({ dietaryRestrictions: e.target.value })}
                  placeholder="Ex.: vegetariano, sem glúten"
                />
              </div>
              <div>
                <label htmlFor="guest-notes" className={labelClass}>
                  Notas
                </label>
                <textarea
                  id="guest-notes"
                  rows={3}
                  className={`${field} h-auto py-2`}
                  value={form.notes}
                  onChange={(e) => set({ notes: e.target.value })}
                />
              </div>
            </div>
          </details>

          {error && (
            <p role="alert" className="rounded-md border border-blush-deep/60 bg-blush-soft px-3 py-2 text-sm text-rose-800">
              {error}
            </p>
          )}
        </form>
      </SheetContent>
    </Dialog>
  );
}
