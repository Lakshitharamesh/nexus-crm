import api from './client';

export const reportsApi = {
  get: (params) => api.get('/reports', { params }).then((r) => r.data),
  exportCsv: (params) => api.get('/reports/export', { params, responseType: 'blob' }).then((r) => r.data),
};
