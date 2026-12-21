import api from './client';

export const employeesApi = {
  list: (params) => api.get('/employees', { params }).then((r) => r.data),
  listAll: () => api.get('/employees/all').then((r) => r.data),
  create: (data) => api.post('/employees', data).then((r) => r.data),
  update: (id, data) => api.put(`/employees/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/employees/${id}`),
  listDepartments: () => api.get('/employees/departments').then((r) => r.data),
  createDepartment: (data) => api.post('/employees/departments', data).then((r) => r.data),
};
