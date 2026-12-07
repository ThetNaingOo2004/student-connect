import api from './api';

export const projectService = {
  list: (params) => api.get('/projects/', { params }),
  detail: (id) => api.get(`/projects/${id}/`),
  categories: () => api.get('/projects/categories/'),
  create: (payload) => api.post('/projects/create/', payload),
  apply: (payload) => api.post('/applications/', payload),
};
