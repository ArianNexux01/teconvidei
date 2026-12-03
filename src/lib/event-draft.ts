/**
 * Rascunho do evento configurado antes de criar a conta.
 * Fica no localStorage para sobreviver a um refresh ou a um login com Google a meio.
 */

export type EventType = 'WEDDING' | 'BIRTHDAY' | 'CORPORATE' | 'OTHER';

export interface EventDraft {
  eventType: EventType;
  coupleName1: string;
  coupleName2: string;
  weddingDate: string; // yyyy-mm-dd
  ceremonyTime: string;
  receptionTime: string;
  venueName: string;
  venueAddress: string;
  invitationTemplate: string;
}

const STORAGE_KEY = 'eventDraft';

export const EMPTY_DRAFT: EventDraft = {
  eventType: 'WEDDING',
  coupleName1: '',
  coupleName2: '',
  weddingDate: '',
  ceremonyTime: '',
  receptionTime: '',
  venueName: '',
  venueAddress: '',
  invitationTemplate: 'floral-elegante',
};

export const EVENT_TYPES: { value: EventType; label: string; description: string }[] = [
  { value: 'WEDDING', label: 'Casamento', description: 'Cerimónia, copo-d’água e convites para o casal.' },
  { value: 'BIRTHDAY', label: 'Aniversário', description: 'Festa de anos, para crianças ou adultos.' },
  { value: 'CORPORATE', label: 'Evento de empresa', description: 'Lançamentos, jantares e conferências.' },
  { value: 'OTHER', label: 'Outro evento', description: 'Batizados, pedidos, noivados e afins.' },
];

/** Textos dos campos de nomes, que mudam com o tipo de evento. */
export function nameLabels(type: EventType) {
  switch (type) {
    case 'WEDDING':
      return { first: 'Nome de um dos noivos', second: 'Nome do outro noivo', secondRequired: true };
    case 'BIRTHDAY':
      return { first: 'Nome do aniversariante', second: 'Segundo aniversariante (opcional)', secondRequired: false };
    case 'CORPORATE':
      return { first: 'Nome do evento', second: 'Empresa organizadora (opcional)', secondRequired: false };
    default:
      return { first: 'Nome do evento ou do anfitrião', second: 'Segundo nome (opcional)', secondRequired: false };
  }
}

export function loadDraft(): EventDraft {
  if (typeof window === 'undefined') return EMPTY_DRAFT;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...EMPTY_DRAFT, ...JSON.parse(raw) } : EMPTY_DRAFT;
  } catch {
    return EMPTY_DRAFT;
  }
}

export function saveDraft(draft: EventDraft) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
}

export function clearDraft() {
  localStorage.removeItem(STORAGE_KEY);
}

export function hasDraft(): boolean {
  if (typeof window === 'undefined') return false;
  const draft = loadDraft();
  return draft.coupleName1.trim().length > 0;
}

/** Corpo para a API (CreateWeddingDto): só os campos preenchidos. */
export function draftToPayload(draft: EventDraft) {
  const trimmed = (value: string) => value.trim() || undefined;
  return {
    eventType: draft.eventType,
    coupleName1: draft.coupleName1.trim(),
    coupleName2: draft.coupleName2.trim(),
    // Meio-dia UTC: a data não muda de dia por causa do fuso horário
    weddingDate: draft.weddingDate ? `${draft.weddingDate}T12:00:00.000Z` : undefined,
    ceremonyTime: trimmed(draft.ceremonyTime),
    receptionTime: trimmed(draft.receptionTime),
    venueName: trimmed(draft.venueName),
    venueAddress: trimmed(draft.venueAddress),
    invitationTemplate: draft.invitationTemplate || undefined,
  };
}
