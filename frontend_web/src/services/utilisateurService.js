import api from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';

export const utilisateurService = {
  async getAll() {
    const res = await api.get(API_ENDPOINTS.UTILISATEURS);
    return res.data;
  },

  async getById(id) {
    const res = await api.get(`${API_ENDPOINTS.UTILISATEURS}/${id}`);
    return res.data;
  },

  async create(data) {
    const res = await api.post(API_ENDPOINTS.UTILISATEURS, data);
    return res.data;
  },

  async update(id, data) {
    const res = await api.put(`${API_ENDPOINTS.UTILISATEURS}/${id}`, data);
    return res.data;
  },

  async delete(id) {
    const res = await api.delete(`${API_ENDPOINTS.UTILISATEURS}/${id}`);
    return res.data;
  },
};
