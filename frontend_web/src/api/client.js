import axios from 'axios';
import { authService } from '../services/authService';

// En développement, '/api' est relayé vers FastAPI (http://127.0.0.1:8000) par Vite.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
});

export class SessionExpiredError extends Error {
  constructor() {
    super('Votre session a expiré. Veuillez vous reconnecter.');
    this.code = 'SESSION_EXPIRED';
    this.userMessage = this.message;
  }
}

const detailToMessage = (detail) => {
  if (!detail) return null;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    // Erreurs de validation Pydantic
    return detail
      .map((d) => d?.msg?.replace(/^Value error, /, ''))
      .filter(Boolean)
      .join(' · ');
  }
  return null;
};

/**
 * Jeton attaché à chaque requête. Les appels publics passent { skipAuth: true }.
 * Un jeton expiré est rafraîchi AVANT l'envoi ; sans session valide, la requête
 * n'est pas envoyée (évite un 401 inutile) et la session est close.
 */
api.interceptors.request.use(async (config) => {
  if (config.skipAuth) return config;
  const token = await authService.getValidAccessToken();
  if (!token) {
    authService.expire();
    throw new SessionExpiredError();
  }
  config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error instanceof SessionExpiredError) return Promise.reject(error);

    const { config, response } = error;

    // 401 du backend : jeton révoqué ou horloge décalée. Un seul nouvel essai
    // après rafraîchissement, sinon la session est close.
    if (response?.status === 401 && config && !config.skipAuth && !config._retried) {
      try {
        const token = await authService.refresh();
        if (token) {
          config._retried = true;
          config.headers.Authorization = `Bearer ${token}`;
          return api(config);
        }
      } catch {
        /* erreur réseau pendant le rafraîchissement */
      }
      authService.expire();
      return Promise.reject(new SessionExpiredError());
    }

    let message = detailToMessage(response?.data?.detail);
    if (!message) {
      if (response?.status === 403) message = "Vous n'avez pas la permission d'effectuer cette action.";
      else if (response?.status === 404) message = 'Ressource introuvable.';
      else if (response?.status >= 500) message = 'Le serveur a rencontré une erreur. Réessayez plus tard.';
      else if (!response) message = 'Serveur injoignable. Vérifiez votre connexion.';
      else message = 'Une erreur est survenue.';
    }
    error.userMessage = message;
    return Promise.reject(error);
  }
);

export const errorMessage = (err, fallback = 'Une erreur est survenue.') =>
  err?.userMessage || err?.message || fallback;

export default api;
