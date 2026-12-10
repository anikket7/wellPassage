import apiClient from './client';

export const vitalsApi = {
  list: (params) => apiClient.get('/vitals', { params }).then((r) => r.data.data.vitals),
  create: (payload) => apiClient.post('/vitals', payload).then((r) => r.data.data.vital),
  remove: (id) => apiClient.delete(`/vitals/${id}`).then((r) => r.data),
};
