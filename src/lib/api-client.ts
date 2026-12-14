import { api } from './api';
import type { SeatingConflicts, SeatingPlan, SeatingRule, SeatingRuleKind } from './seating-rules';
import type { VoiceBookOverview } from './voice-book';

export { api };

// Auth API
export const authApi = {
  register: (data: { email: string; password: string; role?: string }) => 
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) => 
    api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  refresh: (refreshToken: string) => 
    api.post('/auth/refresh', { refreshToken }),
  getProfile: () => api.get('/auth/me'),
};

// Wedding API
export const weddingApi = {
  create: (data: any) => api.post('/weddings', data),
  getMyWedding: () => api.get('/weddings/my-wedding'),
  getById: (id: string) => api.get(`/weddings/${id}`),
  update: (id: string, data: any) => api.put(`/weddings/${id}`, data),
  togglePublic: (id: string, enabled: boolean) => 
    api.put(`/weddings/${id}/toggle-public`, { enabled }),
  updateSlug: (id: string, slug: string) => api.put(`/weddings/${id}/slug`, { slug }),
};

// Guests API
export const guestsApi = {
  create: (data: any) => api.post('/guests', data),
  getAll: (weddingId: string) => api.get(`/guests?weddingId=${weddingId}`),
  getById: (id: string) => api.get(`/guests/${id}`),
  update: (id: string, data: any) => api.put(`/guests/${id}`, data),
  delete: (id: string) => api.delete(`/guests/${id}`),
  getStatistics: (weddingId: string) => 
    api.get(`/guests/statistics?weddingId=${weddingId}`),
  importCSV: (weddingId: string, data: any[]) => 
    api.post('/guests/import-csv', { weddingId, data }),
  deleteMany: (weddingId: string, guestIds: string[]) =>
    api.post(`/guests/delete-many?weddingId=${weddingId}`, { guestIds }),
};

// Invitations API
export const invitationsApi = {
  create: (data: any) => api.post('/invitations', data),
  getAll: (weddingId: string) => api.get(`/invitations?weddingId=${weddingId}`),
  getByToken: (token: string) => api.get(`/invitations/token/${token}`),
  send: (id: string) => api.put(`/invitations/${id}/send`),
  // Cria e envia o convite aos convidados escolhidos, num só passo
  sendToGuests: (weddingId: string, guestIds: string[]) =>
    api.post('/invitations/send-to-guests', { weddingId, guestIds }),
  markAsOpened: (token: string) => 
    api.put(`/invitations/token/${token}/opened`),
  markAsResponded: (token: string) => 
    api.put(`/invitations/token/${token}/responded`),
  validateToken: (token: string) => api.get(`/invitations/validate/${token}`),
  // Requer sessão do organizador: quem valida é identificado pelo servidor
  checkIn: (token: string) => api.post(`/invitations/validate/${token}/checkin`),
  // Resposta do convidado pelo link pessoal, sem login
  getRsvp: (token: string) => api.get(`/rsvp/${token}`),
  respondRsvp: (token: string, data: any) => api.post(`/rsvp/${token}`, data),
};

// Seating API
export const seatingApi = {
  createTable: (data: any) => api.post('/seating/tables', data),
  getTables: (weddingId: string) => 
    api.get(`/seating/tables?weddingId=${weddingId}`),
  updateTable: (id: string, data: any) => 
    api.put(`/seating/tables/${id}`, data),
  deleteTable: (id: string) => api.delete(`/seating/tables/${id}`),
  assignGuest: (guestId: string, tableId: string) => 
    api.put('/seating/assign', { guestId, tableId }),
  unassignGuest: (guestId: string) => 
    api.put(`/seating/unassign/${guestId}`),
  assignGuests: (tableId: string, guestIds: string[]) =>
    api.put('/seating/assign-many', { tableId, guestIds }),
  createTablesBulk: (data: { weddingId: string; count: number; capacity: number; shape?: string; prefix?: string }) =>
    api.post('/seating/tables/bulk', data),
  autoAssign: (weddingId: string, onlyConfirmed: boolean) =>
    api.post('/seating/auto-assign', { weddingId, onlyConfirmed }),
  autoSuggest: (weddingId: string) => 
    api.get(`/seating/auto-suggest?weddingId=${weddingId}`),
  // Mesas sem conflitos
  rules: (weddingId: string) => api.get<SeatingRule[]>('/seating/rules', { params: { weddingId } }),
  saveRule: (data: { weddingId: string; guestAId: string; guestBId: string; kind: SeatingRuleKind; note?: string }) =>
    api.post('/seating/rules', data),
  deleteRule: (id: string) => api.delete(`/seating/rules/${id}`),
  conflicts: (weddingId: string) => api.get<SeatingConflicts>('/seating/conflicts', { params: { weddingId } }),
  optimize: (data: { weddingId: string; mode: 'fill' | 'reorganize'; onlyConfirmed: boolean; apply: boolean }) =>
    api.post<SeatingPlan>('/seating/optimize', data),
};

// Budget API
export const budgetApi = {
  create: (data: any) => api.post('/budget', data),
  getAll: (weddingId: string) => api.get(`/budget?weddingId=${weddingId}`),
  getSummary: (weddingId: string) => 
    api.get(`/budget/summary?weddingId=${weddingId}`),
  update: (id: string, data: any) => api.put(`/budget/${id}`, data),
  delete: (id: string) => api.delete(`/budget/${id}`),
};

// Gifts API
export const giftsApi = {
  create: (data: any) => api.post('/gifts', data),
  // Vista do casal (autenticada), com as contribuições
  getAll: (weddingId: string) => api.get(`/gifts?weddingId=${weddingId}`),
  // Vista pública para convidados, sem dados de quem contribuiu
  getPublic: (weddingId: string) => api.get(`/gifts/public?weddingId=${weddingId}`),
  // Ações de convidado: identificam-se com o token pessoal do convite
  markAsPurchased: (id: string, invitationToken: string) =>
    api.put(`/gifts/${id}/purchase`, { invitationToken }),
  contribute: (id: string, data: { invitationToken: string; amount: number; message?: string }) =>
    api.post(`/gifts/${id}/contribute`, data),
  delete: (id: string) => api.delete(`/gifts/${id}`),
};

// Gallery API
export const galleryApi = {
  getAll: (weddingId: string, status?: string) => {
    const query = status ? `?weddingId=${weddingId}&status=${status}` : `?weddingId=${weddingId}`;
    return api.get(`/gallery${query}`);
  },
  approve: (id: string) => api.put(`/gallery/${id}/approve`),
  reject: (id: string) => api.put(`/gallery/${id}/reject`),
  approveAll: (weddingId: string) => api.put(`/gallery/approve-all?weddingId=${weddingId}`),
  delete: (id: string) => api.delete(`/gallery/${id}`),
};

// Vendor Profiles API
export const vendorProfilesApi = {
  create: (data: any) => api.post('/vendor-profiles', data),
  getMyProfile: () => api.get('/vendor-profiles/my-profile'),
  updateMyProfile: (data: any) => api.put('/vendor-profiles/my-profile', data),
  search: (params: any) => api.get('/vendor-profiles/search', { params }),
  getByCategory: (category: string) => api.get(`/vendor-profiles/category/${category}`),
  getById: (id: string) => api.get(`/vendor-profiles/${id}`),
  review: (vendorProfileId: string, weddingId: string, rating: number, comment?: string) =>
    api.post(`/vendor-profiles/${vendorProfileId}/review`, { weddingId, rating, comment }),
};

// Vendor Contracts API
export const vendorContractsApi = {
  create: (data: { vendorProfileId: string; weddingId: string; proposedPrice: number; proposedMessage?: string }) => 
    api.post('/vendor-contracts', data),
  getMyContracts: () => api.get('/vendor-contracts/vendor/my-contracts'),
  getWeddingContracts: (weddingId: string) => api.get(`/vendor-contracts/wedding/${weddingId}`),
  getById: (contractId: string) => api.get(`/vendor-contracts/${contractId}`),
  respond: (contractId: string, data: { accept: boolean; responseMessage?: string; finalCost?: number }) => 
    api.patch(`/vendor-contracts/${contractId}/respond`, data),
};

// Vendor Messages API (Chat)
export const vendorMessagesApi = {
  send: (data: { contractId: string; message: string }) => 
    api.post('/vendor-messages', data),
  getContractMessages: (contractId: string) => 
    api.get(`/vendor-messages/contract/${contractId}`),
  getUnreadCount: () => 
    api.get('/vendor-messages/unread-count'),
};

// Livro de vozes
export const voiceBookApi = {
  overview: (weddingId: string) => api.get<VoiceBookOverview>('/voice-book', { params: { weddingId } }),
  setOpen: (weddingId: string, open: boolean) => api.put('/voice-book/settings', { weddingId, open }),
  updateMessage: (id: string, data: { includeInBook?: boolean; transcript?: string; authorName?: string; photoId?: string | null }) =>
    api.patch(`/voice-book/messages/${id}`, data),
  deleteMessage: (id: string) => api.delete(`/voice-book/messages/${id}`),
  transcribe: (id: string) => api.post(`/voice-book/messages/${id}/transcribe`),
  previewPdf: (weddingId: string) => api.get<Blob>('/voice-book/preview.pdf', { params: { weddingId }, responseType: 'blob' }),
  qrCardsPdf: (weddingId: string) => api.get<Blob>('/voice-book/qr-cards.pdf', { params: { weddingId }, responseType: 'blob' }),
};

// Convites impressos
export const printOrdersApi = {
  pricing: () => api.get<{ unitPriceKz: number; voiceBookPriceKz: number }>('/print-orders/pricing'),
  credits: (weddingId: string) =>
    api.get<{ included: number; used: number; available: number }>('/print-orders/credits', { params: { weddingId } }),
  list: (weddingId: string, kind: 'INVITATIONS' | 'VOICE_BOOK' = 'INVITATIONS') =>
    api.get('/print-orders', { params: { weddingId, kind } }),
  createVoiceBook: (data: {
    weddingId: string;
    copies: number;
    deliveryMethod: 'DELIVERY' | 'PICKUP';
    recipientName: string;
    recipientPhone: string;
    deliveryAddress?: string;
    notes?: string;
  }) => api.post('/print-orders/voice-book', data),
  create: (data: {
    weddingId: string;
    guestIds: string[];
    deliveryMethod: 'DELIVERY' | 'PICKUP';
    recipientName: string;
    recipientPhone: string;
    deliveryAddress?: string;
    notes?: string;
  }) => api.post('/print-orders', data),
  checkout: (id: string, data: { method: 'GPO' | 'REF'; phone: string }) => api.post(`/print-orders/${id}/checkout`, data),
  cancel: (id: string) => api.post(`/print-orders/${id}/cancel`),
};

// Grouped API Client (for convenience)
export const apiClient = {
  api,
  authApi,
  weddingApi,
  guestsApi,
  invitationsApi,
  seatingApi,
  budgetApi,
  giftsApi,
  galleryApi,
  vendorProfilesApi,
  vendorContractsApi,
  vendorMessagesApi,
  printOrdersApi,
  voiceBookApi,
};
