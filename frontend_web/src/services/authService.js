import axios from 'axios';
import { ROLES } from '../utils/constants';

const REALM = import.meta.env.VITE_KEYCLOAK_REALM || 'velosf';
const CLIENT_ID = import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'velosf-web';
// Vide par défaut : '/realms' est relayé vers Keycloak par le proxy Vite.
const KEYCLOAK_URL = (import.meta.env.VITE_KEYCLOAK_URL || '').replace(/\/$/, '');
const OIDC_BASE = `${KEYCLOAK_URL}/realms/${REALM}/protocol/openid-connect`;

const STORAGE_KEY = 'velosf_session';
const LEGACY_KEYS = ['velosf_token', 'velosf_role', 'velosf_user'];
// Marge de sécurité : un jeton qui expire dans moins de 30 s est considéré expiré.
const EXPIRY_SKEW_MS = 30_000;

/* ------------------------------------------------------------------ */
/* Événements de session (connexion, rafraîchissement, expiration)     */
/* ------------------------------------------------------------------ */
const listeners = new Set();
export const onAuthChange = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const emit = (type) => listeners.forEach((fn) => fn(type));

/* ------------------------------------------------------------------ */
/* JWT                                                                  */
/* ------------------------------------------------------------------ */
export const decodeJwt = (token) => {
  try {
    const part = token.split('.')[1];
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
};

const isExpired = (expiresAt, skew = EXPIRY_SKEW_MS) =>
  !expiresAt || Date.now() >= expiresAt - skew;

const extractRole = (claims) => {
  const roles = [
    ...(claims?.realm_access?.roles || []),
    ...(claims?.resource_access?.[CLIENT_ID]?.roles || []),
  ];
  if (roles.includes('RESPONSABLE') || roles.includes('ADMIN')) return ROLES.RESPONSABLE;
  if (roles.includes('TECHNICIEN')) return ROLES.TECHNICIEN;
  if (roles.includes('ABONNE')) return ROLES.ABONNE;
  if (roles.includes('UTILISATEUR_OCCASIONNEL')) return ROLES.OCCASIONNEL;
  return null;
};

/* ------------------------------------------------------------------ */
/* Stockage : localStorage si « Se souvenir de moi », sinon onglet seul */
/* ------------------------------------------------------------------ */
const storages = () => [window.localStorage, window.sessionStorage];

const readStored = () => {
  LEGACY_KEYS.forEach((k) => window.localStorage.removeItem(k));
  for (const store of storages()) {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.accessToken && parsed?.role) return parsed;
    } catch {
      /* contenu corrompu : ignoré puis effacé */
    }
    store.removeItem(STORAGE_KEY);
  }
  return null;
};

const persist = (session) => {
  const target = session.remember ? window.localStorage : window.sessionStorage;
  const other = session.remember ? window.sessionStorage : window.localStorage;
  other.removeItem(STORAGE_KEY);
  target.setItem(STORAGE_KEY, JSON.stringify(session));
};

const wipe = () => storages().forEach((s) => s.removeItem(STORAGE_KEY));

const buildSession = (data, remember) => {
  const claims = decodeJwt(data.access_token);
  if (!claims?.exp) throw new Error('Jeton reçu invalide');

  const role = extractRole(claims);
  if (!role) {
    throw new Error("Ce compte n'a accès à aucun espace VéloSF.");
  }

  const now = Date.now();
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || null,
    expiresAt: claims.exp * 1000,
    // refresh_expires_in = 0 : jeton hors-ligne sans expiration d'inactivité
    refreshExpiresAt: data.refresh_expires_in ? now + data.refresh_expires_in * 1000 : null,
    remember: !!remember,
    role,
    user: {
      id: claims.sub,
      username: claims.preferred_username,
      email: claims.email || claims.preferred_username,
      prenom: claims.given_name || '',
      nom: claims.family_name || '',
      nomComplet: claims.name || [claims.given_name, claims.family_name].filter(Boolean).join(' '),
    },
  };
};

const tokenRequest = (params) =>
  axios.post(`${OIDC_BASE}/token`, new URLSearchParams({ client_id: CLIENT_ID, ...params }), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    timeout: 10_000,
  });

/* ------------------------------------------------------------------ */
/* API publique                                                         */
/* ------------------------------------------------------------------ */
let current = null;
let refreshPromise = null;

const setCurrent = (session) => {
  current = session;
  if (session) persist(session);
  else wipe();
};

export const authService = {
  /** Session valide au démarrage (ou null si les deux jetons sont expirés). */
  restore() {
    const stored = readStored();
    if (!stored) return null;
    const refreshUsable = stored.refreshToken && !isExpired(stored.refreshExpiresAt ?? Infinity, 0);
    if (isExpired(stored.expiresAt) && !refreshUsable) {
      wipe();
      return null;
    }
    current = stored;
    return stored;
  },

  getSession() {
    return current;
  },

  isAccessTokenValid() {
    return !!current && !isExpired(current.expiresAt);
  },

  async login(email, password, remember = true) {
    try {
      const { data } = await tokenRequest({
        grant_type: 'password',
        username: email.trim(),
        password,
        scope: 'openid',
      });
      const session = buildSession(data, remember);
      setCurrent(session);
      emit('login');
      return session;
    } catch (err) {
      if (err.response?.status === 400 || err.response?.status === 401) {
        const code = err.response?.data?.error_description || '';
        if (/disabled/i.test(code)) throw new Error('Ce compte est désactivé.');
        if (/not fully set up/i.test(code)) {
          throw new Error('Votre compte doit être finalisé : vérifiez vos emails.');
        }
        throw new Error('Email ou mot de passe incorrect.');
      }
      if (err.response) throw new Error("Le serveur d'authentification a refusé la connexion.");
      if (err instanceof Error && !err.isAxiosError) throw err;
      throw new Error("Impossible de joindre le serveur d'authentification.");
    }
  },

  /**
   * Renouvelle le jeton d'accès avec le refresh token (une seule requête
   * simultanée). En cas de refus, la session est fermée et 'expired' émis.
   */
  refresh() {
    if (refreshPromise) return refreshPromise;
    const session = current;
    if (!session?.refreshToken || isExpired(session.refreshExpiresAt ?? Infinity, 0)) {
      this.expire();
      return Promise.resolve(null);
    }

    refreshPromise = tokenRequest({ grant_type: 'refresh_token', refresh_token: session.refreshToken })
      .then(({ data }) => {
        const next = buildSession(data, session.remember);
        setCurrent(next);
        emit('refresh');
        return next.accessToken;
      })
      .catch((err) => {
        // Refus explicite (refresh token expiré/révoqué) : fin de session.
        if (err.response?.status === 400 || err.response?.status === 401) {
          this.expire();
          return null;
        }
        throw err; // erreur réseau : la session est conservée
      })
      .finally(() => {
        refreshPromise = null;
      });
    return refreshPromise;
  },

  /** Jeton d'accès valide (rafraîchi si nécessaire) ou null. */
  async getValidAccessToken() {
    if (!current) return null;
    if (!isExpired(current.expiresAt)) return current.accessToken;
    return this.refresh();
  },

  expire() {
    if (!current && !readStored()) return;
    setCurrent(null);
    emit('expired');
  },

  async logout() {
    const session = current;
    setCurrent(null);
    emit('logout');
    // Révocation de la session SSO Keycloak (au mieux).
    if (session?.refreshToken) {
      try {
        await axios.post(
          `${OIDC_BASE}/logout`,
          new URLSearchParams({ client_id: CLIENT_ID, refresh_token: session.refreshToken }),
          { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 5_000 }
        );
      } catch {
        /* la session locale est déjà fermée */
      }
    }
  },

  /** Synchronise l'onglet courant quand un autre onglet change la session. */
  syncFromStorage() {
    const stored = readStored();
    const changed = stored?.accessToken !== current?.accessToken;
    current = stored;
    if (changed) emit(stored ? 'refresh' : 'logout');
  },

  storageKey: STORAGE_KEY,
};
