import api from './api';

export const adminService = {
  getOverview: () => api.get('/admin/overview/'),
  getStudents: () => api.get('/admin/students/'),
  updateStudent: (id, payload) => api.patch(`/admin/students/${id}/`, payload),
  getSkills: () => api.get('/admin/skills/'),
  createSkill: (name) => api.post('/admin/skills/', { name }),
  getCategories: () => api.get('/admin/categories/'),
  createCategory: (name) => api.post('/admin/categories/', { name }),
  getProjects: () => api.get('/admin/projects/'),
  createProject: (payload) => api.post('/admin/projects/', payload),
  updateProject: (id, payload) => api.patch(`/admin/projects/${id}/`, payload),
};
