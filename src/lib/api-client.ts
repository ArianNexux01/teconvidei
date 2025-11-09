import { api } from './api';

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
};

// Invitations API
export const invitationsApi = {
  create: (data: any) => api.post('/invitations', data),
  getAll: (weddingId: string) => api.get(`/invitations?weddingId=${weddingId}`),
  getByToken: (token: string) => api.get(`/invitations/token/${token}`),
  send: (id: string) => api.put(`/invitations/${id}/send`),
  markAsOpened: (token: string) => 
    api.put(`/invitations/token/${token}/opened`),
  markAsResponded: (token: string) => 
    api.put(`/invitations/token/${token}/responded`),
  validateToken: (token: string) => api.get(`/invitations/validate/${token}`),
  checkIn: (token: string, validatedBy: string) => 
    api.post(`/invitations/validate/${token}/checkin`, { validatedBy }),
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
  autoSuggest: (weddingId: string) => 
    api.get(`/seating/auto-suggest?weddingId=${weddingId}`),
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
  getAll: (weddingId: string) => api.get(`/gifts?weddingId=${weddingId}`),
  markAsPurchased: (id: string, purchasedBy: string) => 
    api.put(`/gifts/${id}/purchase`, { purchasedBy }),
  contribute: (id: string, data: any) => 
    api.post(`/gifts/${id}/contribute`, data),
  delete: (id: string) => api.delete(`/gifts/${id}`),
};

// Gallery API
export const galleryApi = {
  upload: (data: any) => api.post('/gallery/upload', data),
  getAll: (weddingId: string, status?: string) => {
    const query = status ? `?weddingId=${weddingId}&status=${status}` : `?weddingId=${weddingId}`;
    return api.get(`/gallery${query}`);
  },
  approve: (id: string) => api.put(`/gallery/${id}/approve`),
  reject: (id: string) => api.put(`/gallery/${id}/reject`),
  delete: (id: string) => api.delete(`/gallery/${id}`),
};

// Vendor Profiles API
export const vendorProfilesApi = {
  create: (data: any) => api.post('/vendor-profiles', data),
  getMyProfile: () => {
    console.log('📡 API Call: GET /vendor-profiles/my-profile');
    return api.get('/vendor-profiles/my-profile');
  },
  updateMyProfile: (data: any) => {
    console.log('📡 API Call: PUT /vendor-profiles/my-profile');
    return api.put('/vendor-profiles/my-profile', data);
  },
  search: (params: any) => {
    console.log('📡 API Call: GET /vendor-profiles/search', params);
    return api.get('/vendor-profiles/search', { params });
  },
  getByCategory: (category: string) => {
    console.log('📡 API Call: GET /vendor-profiles/category/' + category);
    return api.get(`/vendor-profiles/category/${category}`);
  },
  getById: (id: string) => {
    console.log('📡 API Call: GET /vendor-profiles/' + id);
    console.log('📡 ID type:', typeof id, 'ID value:', id);
    const url = `/vendor-profiles/${id}`;
    console.log('📡 Full URL:', url);
    return api.get(url);
  },
  review: (vendorProfileId: string, weddingId: string, rating: number, comment?: string) => {
    console.log('📡 API Call: POST /vendor-profiles/' + vendorProfileId + '/review');
    return api.post(`/vendor-profiles/${vendorProfileId}/review`, { weddingId, rating, comment });
  },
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
};
