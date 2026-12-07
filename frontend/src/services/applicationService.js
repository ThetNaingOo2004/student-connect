import api from './api';

export const applicationService = {
  submit: (payload) => api.post('/applications/', payload),
  getMine: () => api.get('/applications/me/'),
  getReviewable: () => api.get('/applications/review/'),
  withdraw: (appId) => api.patch(`/applications/${appId}/withdraw/`),
  accept: (appId, reviewer_comment = '') => api.post(`/applications/${appId}/accept/`, { reviewer_comment }),
  reject: (appId, reviewer_comment = '') => api.post(`/applications/${appId}/reject/`, { reviewer_comment }),
};
