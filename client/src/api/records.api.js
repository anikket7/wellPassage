import apiClient from './client';

export const recordsApi = {
  list: (params) => apiClient.get('/records', { params }).then((r) => r.data),
  getById: (id) => apiClient.get(`/records/${id}`).then((r) => r.data.data.record),
  getFileBlob: (id) =>
    apiClient.get(`/records/${id}/file`, { responseType: 'blob' }).then((r) => r.data),
  getStatus: (id) => apiClient.get(`/records/${id}/status`).then((r) => r.data.data),
  upload: (formData, onUploadProgress) =>
    apiClient
      .post('/records', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress,
      })
      .then((r) => r.data.data.records),
  update: (id, payload) =>
    apiClient.patch(`/records/${id}`, payload).then((r) => r.data.data.record),
  remove: (id) => apiClient.delete(`/records/${id}`).then((r) => r.data),
  reprocess: (id) => apiClient.post(`/records/${id}/reprocess`).then((r) => r.data.data.record),
  getTimeline: (params) =>
    apiClient.get('/records/timeline', { params }).then((r) => r.data.data.events),
};
