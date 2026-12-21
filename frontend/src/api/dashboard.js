import api from './client';

export const dashboardApi = {
  get: () => api.get('/dashboard').then((r) => r.data),
  search: (q) => api.get('/search', { params: { q } }).then((r) => r.data),
  getNotifications: () => api.get('/notifications').then((r) => r.data),
  markNotificationRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllNotificationsRead: () => api.patch('/notifications/read-all'),
};
