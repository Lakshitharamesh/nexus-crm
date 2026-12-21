import api from './client';

export const customersApi = {
  list: (params) => api.get('/customers', { params }).then((r) => r.data),
  listAll: () => api.get('/customers/all').then((r) => r.data),
  getProfile: (id) => api.get(`/customers/${id}/profile`).then((r) => r.data),
  create: (data) => api.post('/customers', data).then((r) => r.data),
  update: (id, data) => api.put(`/customers/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/customers/${id}`),
  addNote: (id, data) => api.post(`/customers/${id}/notes`, data).then((r) => r.data),
  addDocument: (id, data) => api.post(`/customers/${id}/documents`, data).then((r) => r.data),
  deleteDocument: (docId) => api.delete(`/customers/documents/${docId}`),
};
