import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { Sidebar } from './components/common/Sidebar';

// Public Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

// Portal Pages
import { DashboardPage } from './pages/DashboardPage';
import { VelosPage } from './pages/VelosPage';
import { StationsPage } from './pages/StationsPage';
import { LocationsPage } from './pages/LocationsPage';
import { ReparationsPage } from './pages/ReparationsPage';
import { MissionsPage } from './pages/MissionsPage';
import { CartesPage } from './pages/CartesPage';
import { TechnicienDashboardPage } from './pages/technicien/TechnicienDashboardPage';
import { AbonneDashboardPage } from './pages/abonne/AbonneDashboardPage';
import { OccasionnelDashboardPage } from './pages/occasionnel/OccasionnelDashboardPage';

// Layout wrapper for authenticated portals
const PortalLayout = ({ children }) => {
  return (
    <div className="flex min-h-screen bg-slate-50 font-sans">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-y-auto">
        {children}
      </main>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Espace Responsable (Full Management) */}
          <Route
            path="/responsable/*"
            element={
              <ProtectedRoute allowedRoles={['RESPONSABLE']}>
                <PortalLayout>
                  <Routes>
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="velos" element={<VelosPage />} />
                    <Route path="stations" element={<StationsPage />} />
                    <Route path="locations" element={<LocationsPage />} />
                    <Route path="reparations" element={<ReparationsPage />} />
                    <Route path="missions" element={<MissionsPage />} />
                    <Route path="cartes" element={<CartesPage />} />
                    <Route path="*" element={<Navigate to="dashboard" replace />} />
                  </Routes>
                </PortalLayout>
              </ProtectedRoute>
            }
          />

          {/* Espace Technicien (Atelier & Régulation) */}
          <Route
            path="/technicien/*"
            element={
              <ProtectedRoute allowedRoles={['TECHNICIEN', 'RESPONSABLE']}>
                <PortalLayout>
                  <Routes>
                    <Route path="dashboard" element={<TechnicienDashboardPage />} />
                    <Route path="reparations" element={<ReparationsPage />} />
                    <Route path="missions" element={<MissionsPage />} />
                    <Route path="velos" element={<VelosPage />} />
                    <Route path="*" element={<Navigate to="dashboard" replace />} />
                  </Routes>
                </PortalLayout>
              </ProtectedRoute>
            }
          />

          {/* Espace Abonné (Réservation, Déverrouillage, Carte) */}
          <Route
            path="/abonne/*"
            element={
              <ProtectedRoute allowedRoles={['ABONNE', 'RESPONSABLE']}>
                <PortalLayout>
                  <Routes>
                    <Route path="dashboard" element={<AbonneDashboardPage />} />
                    <Route path="stations" element={<StationsPage />} />
                    <Route path="velos" element={<VelosPage />} />
                    <Route path="trajets" element={<LocationsPage />} />
                    <Route path="*" element={<Navigate to="dashboard" replace />} />
                  </Routes>
                </PortalLayout>
              </ProtectedRoute>
            }
          />

          {/* Espace Utilisateur Occasionnel (Pass Découverte) */}
          <Route
            path="/occasionnel/*"
            element={
              <ProtectedRoute allowedRoles={['UTILISATEUR_OCCASIONNEL', 'RESPONSABLE']}>
                <PortalLayout>
                  <Routes>
                    <Route path="dashboard" element={<OccasionnelDashboardPage />} />
                    <Route path="stations" element={<StationsPage />} />
                    <Route path="velos" element={<VelosPage />} />
                    <Route path="*" element={<Navigate to="dashboard" replace />} />
                  </Routes>
                </PortalLayout>
              </ProtectedRoute>
            }
          />

          {/* Default fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
