import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService, onAuthChange } from '../services/authService';
import { homeRouteFor, ROLES } from '../utils/constants';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(() => authService.restore());
  // Vrai tant que la session restaurée n'a pas un jeton d'accès valide
  // (rafraîchissement en cours) : évite une redirection prématurée.
  const [initializing, setInitializing] = useState(
    () => !!session && !authService.isAccessTokenValid()
  );
  // 'expired' | 'logout' | null : raison de la dernière fin de session
  const [endReason, setEndReason] = useState(null);

  // Rafraîchissement initial si le jeton d'accès stocké a expiré
  useEffect(() => {
    if (!initializing) return;
    authService
      .getValidAccessToken()
      .catch(() => null)
      .finally(() => setInitializing(false));
  }, [initializing]);

  // Écoute des événements de session (connexion, refresh, expiration…)
  useEffect(
    () =>
      onAuthChange((type) => {
        setSession(authService.getSession());
        if (type === 'expired' || type === 'logout') setEndReason(type);
        if (type === 'login') setEndReason(null);
      }),
    []
  );

  // Synchronisation entre onglets (connexion / déconnexion ailleurs)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === authService.storageKey) authService.syncFromStorage();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Fin de session programmée à l'expiration du refresh token
  useEffect(() => {
    if (!session?.refreshExpiresAt) return undefined;
    const delay = session.refreshExpiresAt - Date.now();
    if (delay <= 0) {
      authService.expire();
      return undefined;
    }
    const id = window.setTimeout(() => authService.expire(), Math.min(delay, 2 ** 31 - 1));
    return () => window.clearTimeout(id);
  }, [session?.refreshExpiresAt]);

  // Au retour sur l'onglet, vérifier que la session est toujours valable
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && authService.getSession()) {
        authService.getValidAccessToken().catch(() => null);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const login = useCallback(
    (email, password, remember) => authService.login(email, password, remember),
    []
  );
  const logout = useCallback(() => authService.logout(), []);
  const clearEndReason = useCallback(() => setEndReason(null), []);

  const value = useMemo(() => {
    const role = session?.role || null;
    return {
      session,
      user: session?.user || null,
      role,
      isAuthenticated: !!session,
      initializing,
      endReason,
      clearEndReason,
      login,
      logout,
      isResponsable: role === ROLES.RESPONSABLE,
      isTechnicien: role === ROLES.TECHNICIEN,
      isAbonne: role === ROLES.ABONNE,
      isOccasionnel: role === ROLES.OCCASIONNEL,
      homeRoute: homeRouteFor(role),
    };
  }, [session, initializing, endReason, login, logout, clearEndReason]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans un AuthProvider');
  return ctx;
};
