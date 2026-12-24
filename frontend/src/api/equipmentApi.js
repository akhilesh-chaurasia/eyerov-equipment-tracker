import api from './axiosClient';

export const listEquipment = (params) => api.get('/equipment', { params }).then((r) => r.data);
export const createEquipment = (body) => api.post('/equipment', body);
export const updateEquipment = (id, body) => api.patch(`/equipment/${id}`, body);
export const deleteEquipment = (id) => api.delete(`/equipment/${id}`);
export const getEquipment = (id) => api.get(`/equipment/${id}`).then((r) => r.data.data);
export const getStats = () => api.get('/equipment/stats').then((r) => r.data.data);
