import apiClient from './client';

export const summariesApi = {
  getByAppointment: (appointmentId) =>
    apiClient.get(`/summaries/appointment/${appointmentId}`).then((r) => r.data.data),
  regenerate: (appointmentId) =>
    apiClient
      .post(`/summaries/appointment/${appointmentId}/regenerate`)
      .then((r) => r.data.data.summary),
  exportPdf: (appointmentId) =>
    apiClient
      .get(`/summaries/appointment/${appointmentId}/export`, { responseType: 'blob' })
      .then((r) => r.data),
  submitFeedback: (summaryId, payload) =>
    apiClient.post(`/summaries/${summaryId}/feedback`, payload).then((r) => r.data.data.summary),
  askQuestion: (patientId, question) =>
    apiClient.post(`/summaries/patient/${patientId}/ask`, { question }).then((r) => r.data.data),
};
