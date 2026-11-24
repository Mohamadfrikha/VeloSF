import api from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';

export const locationService = {
  async getAll() {
    const res = await api.get(API_ENDPOINTS.LOCATIONS);
    return res.data;
  },

  async getById(id) {
    const res = await api.get(`${API_ENDPOINTS.LOCATIONS}/${id}`);
    return res.data;
  },

  async louer(data) {
    const res = await api.post(`${API_ENDPOINTS.LOCATIONS}/louer`, data);
    return res.data;
  },

  async restituer(data) {
    const res = await api.post(`${API_ENDPOINTS.LOCATIONS}/restituer`, data);
    return res.data;
  },
};
