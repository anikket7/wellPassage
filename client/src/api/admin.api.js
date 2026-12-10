import apiClient from './client';

export const adminApi = {
  getStats: () => apiClient.get('/admin/stats').then((r) => r.data.data),
  getAiMetrics: () => apiClient.get('/admin/ai-metrics').then((r) => r.data.data),
  getDoctors: (status) =>
    apiClient.get('/admin/doctors', { params: { status } }).then((r) => r.data.data.doctors),
  getDoctorDocBlob: (doctorId, docIndex) =>
    apiClient
      .get(`/admin/doctors/${doctorId}/documents/${docIndex}/file`, { responseType: 'blob' })
      .then((r) => r.data),
  verifyDoctor: (id, payload) =>
    apiClient.patch(`/admin/doctors/${id}/verify`, payload).then((r) => r.data.data.doctor),
  getUsers: (params) => apiClient.get('/admin/users', { params }).then((r) => r.data.data.users),
  updateUserStatus: (id, isActive) =>
    apiClient.patch(`/admin/users/${id}/status`, { isActive }).then((r) => r.data.data.user),
  getAppointments: (params) =>
    apiClient.get('/admin/appointments', { params }).then((r) => r.data.data.appointments),
  getAuditLogs: (params) =>
    apiClient.get('/admin/audit-logs', { params }).then((r) => r.data.data.logs),
  exportAuditCsv: (params) =>
    apiClient
      .get('/admin/audit-logs', { params: { ...params, format: 'csv' }, responseType: 'blob' })
      .then((r) => r.data),
  getFaqs: () => apiClient.get('/admin/faqs').then((r) => r.data.data.faqs),
  createFaq: (payload) => apiClient.post('/admin/faqs', payload).then((r) => r.data.data.faq),
  updateFaq: (id, payload) =>
    apiClient.put(`/admin/faqs/${id}`, payload).then((r) => r.data.data.faq),
  deleteFaq: (id) => apiClient.delete(`/admin/faqs/${id}`).then((r) => r.data),
  getContactMessages: () =>
    apiClient.get('/admin/contact-messages').then((r) => r.data.data.messages),
  updateContactStatus: (id, status) =>
    apiClient.patch(`/admin/contact-messages/${id}`, { status }).then((r) => r.data.data.message),
};
