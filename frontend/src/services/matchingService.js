import api from './api';

export const matchingService = {
  getRecommendedProjects: () => api.get('/matching/projects/'),
  getProjectMatch: (projectId) => api.get(`/matching/projects/${projectId}/`),
};
