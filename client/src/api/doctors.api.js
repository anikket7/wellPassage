import apiClient from './client';

export const doctorsApi = {
  search: (params) => apiClient.get('/doctors', { params }).then((r) => r.data),
  match: (complaint) =>
    apiClient.post('/doctors/match', { complaint }).then((r) => r.data.data.suggestions),
  getById: (id) => apiClient.get(`/doctors/${id}`).then((r) => r.data.data.doctor),
  getSlots: (id, date) =>
    apiClient.get(`/doctors/${id}/slots`, { params: { date } }).then((r) => r.data.data.slots),
  getReviews: (id) => apiClient.get(`/doctors/${id}/reviews`).then((r) => r.data.data.reviews),
  getMyProfile: () => apiClient.get('/doctors/me/profile').then((r) => r.data.data),
  updateMyProfile: (payload) =>
    apiClient.put('/doctors/me/profile', payload).then((r) => r.data.data),
  uploadDocuments: (formData) =>
    apiClient
      .post('/doctors/me/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data.data.profile),
  updateAvailability: (availability) =>
    apiClient.put('/doctors/me/availability', { availability }).then((r) => r.data.data.profile),
  addTimeOff: (payload) =>
    apiClient.post('/doctors/me/time-off', payload).then((r) => r.data.data.profile),
  removeTimeOff: (id) =>
    apiClient.delete(`/doctors/me/time-off/${id}`).then((r) => r.data.data.profile),
  getDashboard: () => apiClient.get('/doctors/me/dashboard').then((r) => r.data.data),
};
