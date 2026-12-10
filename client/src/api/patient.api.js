import apiClient from './client';

export const patientApi = {
  getProfile: () => apiClient.get('/patients/me/profile').then((r) => r.data.data),
  updateProfile: (payload) =>
    apiClient.put('/patients/me/profile', payload).then((r) => r.data.data),
  addFamilyMember: (payload) =>
    apiClient.post('/patients/me/family-members', payload).then((r) => r.data.data.familyMembers),
  updateFamilyMember: (memberId, payload) =>
    apiClient
      .put(`/patients/me/family-members/${memberId}`, payload)
      .then((r) => r.data.data.familyMembers),
  deleteFamilyMember: (memberId) =>
    apiClient
      .delete(`/patients/me/family-members/${memberId}`)
      .then((r) => r.data.data.familyMembers),
  getDashboard: () => apiClient.get('/patients/me/dashboard').then((r) => r.data.data),
  exportData: () =>
    apiClient.get('/patients/me/export', { responseType: 'blob' }).then((r) => r.data),
  deleteAccount: () => apiClient.delete('/patients/me/account').then((r) => r.data),
};
