import React, { createContext, useContext, useState, useEffect } from 'react';
import { keycloakAuthService } from '../services/keycloakAuthService';
import { ROLES } from '../utils/constants';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(() => {
    return keycloakAuthService.getCurrentSession();
  });

  const [loading, setLoading] = useState(false);

  const login = async (username, password) => {
    setLoading(true);
    try {
      const sess = await keycloakAuthService.login(username, password);
      setSession(sess);
      return sess;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    keycloakAuthService.clearSession();
    setSession(null);
  };

  const role = session?.role || null;
  const user = session?.user || null;
  const isAuthenticated = !!session?.token;

  const isResponsable = role === ROLES.RESPONSABLE;
  const isTechnicien = role === ROLES.TECHNICIEN;
  const isAbonne = role === ROLES.ABONNE;
  const isOccasionnel = role === ROLES.OCCASIONNEL;

  const getHomeRoute = (targetRole = role) => {
    switch (targetRole) {
      case ROLES.RESPONSABLE:
        return '/responsable/dashboard';
      case ROLES.TECHNICIEN:
        return '/technicien/dashboard';
      case ROLES.ABONNE:
        return '/abonne/dashboard';
      case ROLES.OCCASIONNEL:
        return '/occasionnel/dashboard';
      default:
        return '/';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        role,
        user,
        isAuthenticated,
        loading,
        login,
        logout,
        isResponsable,
        isTechnicien,
        isAbonne,
        isOccasionnel,
        getHomeRoute,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
