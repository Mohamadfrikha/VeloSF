import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { homeRouteFor } from '../../utils/constants';
import { FullPageLoader } from '../ui/Loader';

/**
 * Accès réservé aux utilisateurs connectés ayant l'un des rôles autorisés.
 * Non connecté → /login (avec la page demandée) ; mauvais rôle → son espace.
 */
export const ProtectedRoute = ({ roles, children }) => {
  const { isAuthenticated, initializing, role, endReason } = useAuth();
  const location = useLocation();

  if (initializing) return <FullPageLoader />;

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: `${location.pathname}${location.search}`,
          reason: endReason === 'expired' ? 'expired' : undefined,
        }}
      />
    );
  }

  if (roles && !roles.includes(role)) {
    return <Navigate to={homeRouteFor(role)} replace />;
  }

  return children;
};

/** Pages d'authentification : inaccessibles une fois connecté. */
export const GuestRoute = ({ children }) => {
  const { isAuthenticated, initializing, role } = useAuth();
  const location = useLocation();

  if (initializing) return <FullPageLoader />;

  if (isAuthenticated) {
    const from = location.state?.from;
    const home = homeRouteFor(role);
    // Ne renvoyer vers la page demandée que si elle appartient à l'espace du rôle
    const target = from && from.startsWith(home.split('/').slice(0, 2).join('/')) ? from : home;
    return <Navigate to={target} replace />;
  }

  return children;
};
