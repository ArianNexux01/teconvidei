import axios from 'axios';

/**
 * Sessão do protocolo na porta do evento: entra-se com o código que o casal criou, sem conta.
 * Fica só em sessionStorage (fecha-se com o separador) e nunca se mistura com o login normal.
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const KEY = 'doorSession';

export interface DoorSession {
  accessToken: string;
  expiresAt: number;
  wedding: { coupleName1: string; coupleName2: string; weddingDate: string | null };
}

export interface DoorGuest {
  id: string;
  firstName: string;
  lastName: string;
  rsvpStatus: string;
  plusOne: boolean;
  plusOneName: string | null;
  tableName: string | null;
  validatedAt: string | null;
  validatedBy: string | null;
}

export interface DoorGuestList {
  wedding: { coupleName1: string; coupleName2: string; weddingDate: string | null; ceremonyVenue: string | null } | null;
  stats: { total: number; checkedIn: number };
  guests: DoorGuest[];
}

export interface DoorInvite {
  guest: { id: string; firstName: string; lastName: string; rsvpStatus: string; tableName?: string };
  wedding: { coupleName1: string; coupleName2: string; weddingDate: string | null; ceremonyVenue: string | null; receptionVenue: string | null };
  validatedAt: string | null;
  validatedBy: string | null;
}

export function loadDoorSession(): DoorSession | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as DoorSession;
    if (!session.accessToken || session.expiresAt < Date.now()) {
      sessionStorage.removeItem(KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function clearDoorSession() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* sem armazenamento: nada a limpar */
  }
}

const client = axios.create({ baseURL: `${API_URL}/door` });

client.interceptors.request.use((config) => {
  const session = loadDoorSession();
  if (session) config.headers.Authorization = `Bearer ${session.accessToken}`;
  return config;
});

export const doorApi = {
  async login(code: string): Promise<DoorSession> {
    const { data } = await client.post('/login', { code });
    const session: DoorSession = {
      accessToken: data.accessToken,
      expiresAt: Date.now() + data.expiresIn * 1000,
      wedding: data.wedding,
    };
    try {
      sessionStorage.setItem(KEY, JSON.stringify(session));
    } catch {
      /* a sessão vale só nesta página se o armazenamento falhar */
    }
    return session;
  },
  guests: async (): Promise<DoorGuestList> => (await client.get('/guests')).data,
  invite: async (token: string): Promise<DoorInvite> => (await client.get(`/invite/${encodeURIComponent(token)}`)).data,
  inviteByCode: async (code: string): Promise<DoorInvite> => (await client.get(`/code/${encodeURIComponent(code)}`)).data,
  checkInByToken: async (token: string) => (await client.post(`/invite/${encodeURIComponent(token)}/checkin`)).data,
  checkInGuest: async (guestId: string) => (await client.post(`/guests/${encodeURIComponent(guestId)}/checkin`)).data,
};

export function doorErrorMessage(error: any, fallback: string): string {
  const message = error?.response?.data?.message;
  if (typeof message === 'string') return message;
  if (Array.isArray(message) && message[0]) return String(message[0]);
  return fallback;
}
