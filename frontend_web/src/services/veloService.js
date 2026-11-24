import api from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';

export const veloService = {
  async getAll() {
    const res = await api.get(API_ENDPOINTS.VELOS);
    return res.data;
  },

  async getById(id) {
    const res = await api.get(`${API_ENDPOINTS.VELOS}/${id}`);
    return res.data;
  },

  async create(data) {
    const res = await api.post(API_ENDPOINTS.VELOS, data);
    return res.data;
  },

  async update(id, data) {
    const res = await api.put(`${API_ENDPOINTS.VELOS}/${id}`, data);
    return res.data;
  },

  async delete(id) {
    const res = await api.delete(`${API_ENDPOINTS.VELOS}/${id}`);
    return res.data;
  },

  async getTypes() {
    const res = await api.get(API_ENDPOINTS.TYPE_VELOS);
    return res.data;
  },

  async createType(data) {
    const res = await api.post(API_ENDPOINTS.TYPE_VELOS, data);
    return res.data;
  },
};
