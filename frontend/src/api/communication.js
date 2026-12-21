import api from './client';

export const communicationApi = {
  list: (params) => api.get('/communication', { params }).then((r) => r.data),
  create: (data) => api.post('/communication', data).then((r) => r.data),
};
