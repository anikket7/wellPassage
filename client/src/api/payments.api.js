import apiClient from './client';

export const paymentsApi = {
  createOrder: (appointmentId) =>
    apiClient.post('/payments/order', { appointmentId }).then((r) => r.data.data),
  verify: (payload) => apiClient.post('/payments/verify', payload).then((r) => r.data.data),
};

export const notificationsApi = {
  list: () => apiClient.get('/notifications').then((r) => r.data.data),
  markRead: (id) => apiClient.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => apiClient.patch('/notifications/read-all').then((r) => r.data),
};
