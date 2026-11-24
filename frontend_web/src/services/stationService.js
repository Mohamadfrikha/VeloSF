import api from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';

export const stationService = {
  async getAll() {
    const res = await api.get(API_ENDPOINTS.STATIONS);
    return res.data;
  },

  async getById(id) {
    const res = await api.get(`${API_ENDPOINTS.STATIONS}/${id}`);
    return res.data;
  },

  async create(data) {
    const res = await api.post(API_ENDPOINTS.STATIONS, data);
    return res.data;
  },

  async update(id, data) {
    const res = await api.put(`${API_ENDPOINTS.STATIONS}/${id}`, data);
    return res.data;
  },

  async delete(id) {
    const res = await api.delete(`${API_ENDPOINTS.STATIONS}/${id}`);
    return res.data;
  },
};
