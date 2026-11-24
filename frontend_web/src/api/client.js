import axios from 'axios';

// When running in Vite dev mode, '/api' is proxied to 'http://127.0.0.1:8000/api'
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('velosf_token');
    const role = localStorage.getItem('velosf_role');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else if (role) {
      config.headers.Authorization = `Bearer test-${role.toLowerCase()}`;
    } else {
      // Default to occasionnel visitor bearer token so public pages (landing, station preview) can load
      config.headers.Authorization = `Bearer test-utilisateur_occasionnel`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.detail || error.message || 'Une erreur est survenue';
    console.error('API Error:', {
      url: error.config?.url,
      status: error.response?.status,
      message,
    });
    return Promise.reject({ ...error, userMessage: message });
  }
);

export default api;
