import apiClient from './client';

export const consentsApi = {
  list: () => apiClient.get('/consents').then((r) => r.data.data.consents),
  grant: (payload) => apiClient.post('/consents', payload).then((r) => r.data.data.consent),
  revoke: (id) => apiClient.delete(`/consents/${id}`).then((r) => r.data.data.consent),
};
