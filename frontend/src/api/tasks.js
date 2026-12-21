import api from './client';

export const tasksApi = {
  list: (params) => api.get('/tasks', { params }).then((r) => r.data),
  calendar: () => api.get('/tasks/calendar').then((r) => r.data),
  create: (data) => api.post('/tasks', data).then((r) => r.data),
  update: (id, data) => api.put(`/tasks/${id}`, data).then((r) => r.data),
  toggle: (id) => api.patch(`/tasks/${id}/toggle`).then((r) => r.data),
  remove: (id) => api.delete(`/tasks/${id}`),
};
