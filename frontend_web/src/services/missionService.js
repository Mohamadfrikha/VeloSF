import api from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';

export const missionService = {
  async getAll() {
    const res = await api.get(API_ENDPOINTS.MISSIONS);
    return res.data;
  },

  async getById(id) {
    const res = await api.get(`${API_ENDPOINTS.MISSIONS}/${id}`);
    return res.data;
  },

  async create(data) {
    const res = await api.post(API_ENDPOINTS.MISSIONS, data);
    return res.data;
  },

  async update(id, data) {
    const res = await api.put(`${API_ENDPOINTS.MISSIONS}/${id}`, data);
    return res.data;
  },

  async delete(id) {
    const res = await api.delete(`${API_ENDPOINTS.MISSIONS}/${id}`);
    return res.data;
  },

  async getCamions() {
    const res = await api.get(API_ENDPOINTS.CAMIONS);
    return res.data;
  },

  async getItineraires() {
    const res = await api.get(API_ENDPOINTS.ITINERAIRES);
    return res.data;
  },
};
