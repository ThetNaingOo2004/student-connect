import api from './api';

export const teamService = {
  listMyTeams: () => api.get('/teams/'),
  getOverview: (projectId) => api.get(`/teams/${projectId}/`),

  getMessages: (projectId) => api.get(`/teams/${projectId}/messages/`),
  sendMessage: (projectId, message_text) => api.post(`/teams/${projectId}/messages/`, { message_text }),

  getTasks: (projectId) => api.get(`/teams/${projectId}/tasks/`),
  createTask: (projectId, payload) => api.post(`/teams/${projectId}/tasks/`, payload),
  updateTask: (projectId, taskId, payload) => api.patch(`/teams/${projectId}/tasks/${taskId}/`, payload),
  deleteTask: (projectId, taskId) => api.delete(`/teams/${projectId}/tasks/${taskId}/`),

  getFiles: (projectId) => api.get(`/teams/${projectId}/files/`),
  uploadFile: (projectId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/teams/${projectId}/files/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  downloadFile: (projectId, fileId) =>
    api.get(`/teams/${projectId}/files/${fileId}/`, { responseType: 'blob' }),
  deleteFile: (projectId, fileId) => api.delete(`/teams/${projectId}/files/${fileId}/`),

  getLinks: (projectId) => api.get(`/teams/${projectId}/links/`),
  addLink: (projectId, payload) => api.post(`/teams/${projectId}/links/`, payload),
  deleteLink: (projectId, linkId) => api.delete(`/teams/${projectId}/links/${linkId}/`),

  getAnnouncements: (projectId) => api.get(`/teams/${projectId}/announcements/`),
  createAnnouncement: (projectId, payload) => api.post(`/teams/${projectId}/announcements/`, payload),
};
