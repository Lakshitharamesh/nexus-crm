import api from './client';

export const leadsApi = {
  list: (params) => api.get('/leads', { params }).then((r) => r.data),
  create: (data) => api.post('/leads', data).then((r) => r.data),
  update: (id, data) => api.put(`/leads/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/leads/${id}`),
  convert: (id) => api.post(`/leads/${id}/convert`).then((r) => r.data),
  exportCsv: () => api.get('/leads/export', { responseType: 'blob' }).then((r) => r.data),
  importCsv: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/leads/import', fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
  },
};
