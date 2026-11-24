import api from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';

export const carteService = {
  async getAll() {
    const res = await api.get(API_ENDPOINTS.CARTES);
    return res.data;
  },

  async getById(id) {
    const res = await api.get(`${API_ENDPOINTS.CARTES}/${id}`);
    return res.data;
  },

  async create(data) {
    const res = await api.post(API_ENDPOINTS.CARTES, data);
    return res.data;
  },

  async update(id, data) {
    const res = await api.put(`${API_ENDPOINTS.CARTES}/${id}`, data);
    return res.data;
  },

  async delete(id) {
    const res = await api.delete(`${API_ENDPOINTS.CARTES}/${id}`);
    return res.data;
  },
};
