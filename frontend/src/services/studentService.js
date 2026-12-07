import api from './api';

export const studentService = {
  getMyProfile: () => api.get('/students/me/'),
  updateMyProfile: (payload) => api.patch('/students/me/', payload),
  getPublicProfile: (userId) => api.get(`/students/${userId}/`),
  follow: (userId) => api.post(`/students/${userId}/follow/`),
  unfollow: (userId) => api.delete(`/students/${userId}/follow/`),
  getSkills: () => api.get('/skills/'),
  getInterests: () => api.get('/interests/'),
  getRoles: () => api.get('/roles/'),
};
