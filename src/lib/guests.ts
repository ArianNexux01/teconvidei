/** Tipos e regras partilhadas por convidados, convites e mesas. */

export type RsvpStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'MAYBE';

export interface Guest {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  guestType: 'ADULT' | 'CHILD' | 'INFANT';
  rsvpStatus: RsvpStatus;
  plusOne: boolean;
  plusOneName: string | null;
  familyGroup: string | null;
  /** Com quem gostaria de ficar à mesa (pedido feito no RSVP). */
  seatingWish?: string | null;
  dietaryRestrictions: string | null;
  allergies: string | null;
  notes: string | null;
  tableId: string | null;
  invitationSentAt: string | null;
  invitationValidatedAt: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface Table {
  id: string;
  name: string;
  capacity: number;
  shape: 'round' | 'rectangular' | 'square';
  guests: Guest[];
}

export interface Invitation {
  id: string;
  status: 'DRAFT' | 'SENDING' | 'SENT' | 'DELIVERED' | 'OPENED' | 'RESPONDED' | 'BOUNCED';
  sendTotal: number;
  sendSent: number;
  sendFailed: number;
  sendSkipped: number;
  sendError: string | null;
  sentAt: string | null;
  createdAt: string;
  guests: { id: string }[];
}

/**
 * Nome completo. Versões antigas gravavam o nome inteiro também no apelido
 * ("João Silva" / "João Silva"): nesse caso mostra-o uma só vez.
 */
export function guestName(guest: Pick<Guest, 'firstName' | 'lastName'>): string {
  const first = guest.firstName.trim();
  const last = guest.lastName.trim();
  if (!last || last === first) return first;
  return `${first} ${last}`;
}

/** Divide um nome escrito de uma vez: primeiro nome e o resto. */
export function splitName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  return { firstName: parts[0] ?? '', lastName: parts.slice(1).join(' ') };
}

export function initials(guest: Pick<Guest, 'firstName' | 'lastName'>): string {
  const parts = guestName(guest).split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Lugares ocupados: o convidado e, se tiver, o acompanhante. */
export function seatsFor(guest: Pick<Guest, 'plusOne'>): number {
  return guest.plusOne ? 2 : 1;
}

export function seatsTaken(guests: Pick<Guest, 'plusOne'>[]): number {
  return guests.reduce((sum, guest) => sum + seatsFor(guest), 0);
}

export function hasContact(guest: Pick<Guest, 'email' | 'phone'>): boolean {
  return Boolean(guest.email?.trim() || guest.phone?.trim());
}

export const RSVP: Record<RsvpStatus, { label: string; short: string; className: string }> = {
  ACCEPTED: { label: 'Confirmou', short: 'Confirmou', className: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  DECLINED: { label: 'Não vem', short: 'Não vem', className: 'bg-rose-50 text-rose-800 ring-rose-200' },
  MAYBE: { label: 'Talvez', short: 'Talvez', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  PENDING: { label: 'Sem resposta', short: 'Sem resposta', className: 'bg-gray-50 text-gray-700 ring-gray-200' },
};

export type InviteState = 'not_invited' | 'no_contact' | 'sending' | 'sent';

/** Estado do convite de um convidado, visto pela lista. */
export function inviteState(guest: Guest, sendingGuestIds: Set<string>): InviteState {
  if (sendingGuestIds.has(guest.id)) return 'sending';
  if (guest.invitationSentAt) return 'sent';
  if (!hasContact(guest)) return 'no_contact';
  return 'not_invited';
}

export const INVITE: Record<InviteState, { label: string; className: string }> = {
  not_invited: { label: 'Por convidar', className: 'bg-white text-ink ring-hairline' },
  no_contact: { label: 'Sem contacto', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  sending: { label: 'A enviar', className: 'bg-sky-50 text-sky-800 ring-sky-200' },
  sent: { label: 'Convite enviado', className: 'bg-sand text-ink ring-hairline' },
};

export const GUEST_TYPES = [
  { value: 'ADULT', label: 'Adulto' },
  { value: 'CHILD', label: 'Criança' },
  { value: 'INFANT', label: 'Bebé' },
] as const;

export const TABLE_SHAPES = [
  { value: 'round', label: 'Redonda' },
  { value: 'rectangular', label: 'Retangular' },
  { value: 'square', label: 'Quadrada' },
] as const;

export function formatDate(value: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('pt-PT', opts);
}
