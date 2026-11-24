import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { keycloakAuthService } from '../../services/keycloakAuthService';

export const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, role, getHomeRoute } = useAuth();
  const location = useLocation();

  // Check both React state and localStorage to prevent state transition race condition
  const localSession = keycloakAuthService.getCurrentSession();
  const activeRole = role || localSession?.role;
  const isAuthed = isAuthenticated || !!localSession?.token;

  if (!isAuthed) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(activeRole)) {
    return <Navigate to={getHomeRoute(activeRole)} replace />;
  }

  return children;
};
