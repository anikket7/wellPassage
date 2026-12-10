import apiClient from './client';

export const appointmentsApi = {
  book: (payload) => apiClient.post('/appointments', payload).then((r) => r.data.data.appointment),
  list: (params) =>
    apiClient.get('/appointments', { params }).then((r) => r.data.data.appointments),
  getById: (id) => apiClient.get(`/appointments/${id}`).then((r) => r.data.data.appointment),
  confirm: (id) =>
    apiClient.patch(`/appointments/${id}/confirm`).then((r) => r.data.data.appointment),
  cancel: (id, reason) =>
    apiClient.patch(`/appointments/${id}/cancel`, { reason }).then((r) => r.data.data),
  complete: (id, doctorNotes) =>
    apiClient
      .patch(`/appointments/${id}/complete`, { doctorNotes })
      .then((r) => r.data.data.appointment),
  markNoShow: (id) =>
    apiClient.patch(`/appointments/${id}/no-show`).then((r) => r.data.data.appointment),
  reschedule: (id, payload) =>
    apiClient.patch(`/appointments/${id}/reschedule`, payload).then((r) => r.data.data.appointment),
  createFollowUp: (id, payload) =>
    apiClient.post(`/appointments/${id}/follow-up`, payload).then((r) => r.data.data.appointment),
};
