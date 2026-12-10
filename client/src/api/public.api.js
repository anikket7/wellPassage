import apiClient from './client';

export const publicApi = {
  getStats: () => apiClient.get('/public/stats').then((r) => r.data.data),
  getFaqs: (lang) =>
    apiClient
      .get('/public/faqs', { params: lang ? { lang } : undefined })
      .then((r) => r.data.data.faqs),
  getSpecializations: () =>
    apiClient.get('/public/specializations').then((r) => r.data.data.specializations),
  submitContact: (payload) => apiClient.post('/public/contact', payload).then((r) => r.data),
};
