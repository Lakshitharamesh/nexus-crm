import api from './client';

export const dealsApi = {
  getBoard: () => api.get('/deals/board').then((r) => r.data),
  create: (data) => api.post('/deals', data).then((r) => r.data),
  update: (id, data) => api.put(`/deals/${id}`, data).then((r) => r.data),
  moveStage: (id, stageId) => api.patch(`/deals/${id}/stage`, { stageId }).then((r) => r.data),
  remove: (id) => api.delete(`/deals/${id}`),
};
