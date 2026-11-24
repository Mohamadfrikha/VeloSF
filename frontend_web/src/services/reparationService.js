import api from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';

export const reparationService = {
  async getAll() {
    const res = await api.get(API_ENDPOINTS.REPARATIONS);
    return res.data;
  },

  async getById(id) {
    const res = await api.get(`${API_ENDPOINTS.REPARATIONS}/${id}`);
    return res.data;
  },

  async create(data) {
    const res = await api.post(API_ENDPOINTS.REPARATIONS, data);
    return res.data;
  },

  async update(id, data) {
    const res = await api.put(`${API_ENDPOINTS.REPARATIONS}/${id}`, data);
    return res.data;
  },

  async delete(id) {
    const res = await api.delete(`${API_ENDPOINTS.REPARATIONS}/${id}`);
    return res.data;
  },
};
