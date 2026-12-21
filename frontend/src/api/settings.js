import api from './client';

export const settingsApi = {
  getAll: () => api.get('/settings').then((r) => r.data),
  update: (data) => api.put('/settings', data),
  addLeadStatus: (data) => api.post('/settings/lead-statuses', data).then((r) => r.data),
  deleteLeadStatus: (id) => api.delete(`/settings/lead-statuses/${id}`),
  addPipelineStage: (data) => api.post('/settings/pipeline-stages', data).then((r) => r.data),
  deletePipelineStage: (id) => api.delete(`/settings/pipeline-stages/${id}`),
};
