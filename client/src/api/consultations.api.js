import apiClient from './client';

export const consultationsApi = {
  getRoom: (appointmentId) =>
    apiClient.get(`/consultations/${appointmentId}/room`).then((r) => r.data.data),
  sendJoinEvent: (appointmentId, event) =>
    apiClient.post(`/consultations/${appointmentId}/join-event`, { event }).then((r) => r.data),
  saveNotes: (appointmentId, doctorNotes) =>
    apiClient.patch(`/appointments/${appointmentId}/notes`, { doctorNotes }).then((r) => r.data),
};

export const prescriptionsApi = {
  create: (payload) =>
    apiClient.post('/prescriptions', payload).then((r) => r.data.data.prescription),
  list: () => apiClient.get('/prescriptions').then((r) => r.data.data.prescriptions),
  getById: (id) => apiClient.get(`/prescriptions/${id}`).then((r) => r.data.data.prescription),
  downloadPdf: (id) =>
    apiClient.get(`/prescriptions/${id}/pdf`, { responseType: 'blob' }).then((r) => r.data),
};

export const reviewsApi = {
  create: (payload) => apiClient.post('/reviews', payload).then((r) => r.data.data.review),
};
