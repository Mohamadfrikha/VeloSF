import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { GuestRoute, ProtectedRoute } from './components/routing/RouteGuards';
import { StaffLayout } from './layouts/StaffLayout';
import { ClientLayout } from './layouts/ClientLayout';
import { ROLES } from './utils/constants';

// Public
import { HomePage } from './pages/public/HomePage';
import { ShortTermCardPage } from './pages/public/ShortTermCardPage';
// Authentification
import { LoginPage } from './pages/auth/LoginPage';
import { CardLoginPage } from './pages/auth/CardLoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
// Responsable
import { DashboardPage } from './pages/responsable/DashboardPage';
import { VelosPage } from './pages/responsable/VelosPage';
import { StationsPage as ResponsableStationsPage } from './pages/responsable/StationsPage';
import { FournisseursPage } from './pages/responsable/FournisseursPage';
import { CamionsPage } from './pages/responsable/CamionsPage';
import { ItinerairesPage } from './pages/responsable/ItinerairesPage';
import { MissionsPage } from './pages/responsable/MissionsPage';
import { MouvementsPage } from './pages/responsable/MouvementsPage';
import { ReclamationsPage } from './pages/responsable/ReclamationsPage';
import { TechniciensPage } from './pages/responsable/TechniciensPage';
// Technicien
import { TechnicienDashboardPage } from './pages/technicien/TechnicienDashboardPage';
import { ControleJournalierPage } from './pages/technicien/ControleJournalierPage';
import { TechReclamationsPage } from './pages/technicien/TechReclamationsPage';
import { TechMissionsPage } from './pages/technicien/TechMissionsPage';
import { MissionExecutionPage } from './pages/technicien/MissionExecutionPage';
// Abonné / occasionnel
import { StationsPage as ClientStationsPage } from './pages/client/StationsPage';
import { StationVelosPage } from './pages/client/StationVelosPage';
import { LocationPage } from './pages/client/LocationPage';
import { ComptePage } from './pages/client/ComptePage';

const guest = (page) => <GuestRoute>{page}</GuestRoute>;

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <Routes>
          {/* Pages publiques */}
          <Route path="/" element={<HomePage />} />
          <Route path="/carte-courte-duree" element={<ShortTermCardPage />} />

          {/* Authentification : inaccessible une fois connecté */}
          <Route path="/login" element={guest(<LoginPage />)} />
          <Route path="/login/carte" element={guest(<CardLoginPage />)} />
          <Route path="/inscription" element={guest(<RegisterPage />)} />
          <Route path="/mot-de-passe-oublie" element={guest(<ForgotPasswordPage />)} />
          <Route path="/register" element={<Navigate to="/inscription" replace />} />

          {/* Espace responsable */}
          <Route
            path="/responsable"
            element={
              <ProtectedRoute roles={[ROLES.RESPONSABLE]}>
                <StaffLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="velos" element={<VelosPage />} />
            <Route path="stations" element={<ResponsableStationsPage />} />
            <Route path="fournisseurs" element={<FournisseursPage />} />
            <Route path="camions" element={<CamionsPage />} />
            <Route path="itineraires" element={<ItinerairesPage />} />
            <Route path="missions" element={<MissionsPage />} />
            <Route path="mouvements" element={<MouvementsPage />} />
            <Route path="reclamations" element={<ReclamationsPage />} />
            <Route path="techniciens" element={<TechniciensPage />} />
            <Route path="*" element={<Navigate to="/responsable" replace />} />
          </Route>

          {/* Espace technicien */}
          <Route
            path="/technicien"
            element={
              <ProtectedRoute roles={[ROLES.TECHNICIEN]}>
                <StaffLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<TechnicienDashboardPage />} />
            <Route path="controle" element={<ControleJournalierPage />} />
            <Route path="reclamations" element={<TechReclamationsPage />} />
            <Route path="missions" element={<TechMissionsPage />} />
            <Route path="missions/:missionId" element={<MissionExecutionPage />} />
            <Route path="*" element={<Navigate to="/technicien" replace />} />
          </Route>

          {/* Espace abonné / utilisateur occasionnel */}
          <Route
            path="/espace"
            element={
              <ProtectedRoute roles={[ROLES.ABONNE, ROLES.OCCASIONNEL]}>
                <ClientLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="stations" replace />} />
            <Route path="stations" element={<ClientStationsPage />} />
            <Route path="stations/:stationId" element={<StationVelosPage />} />
            <Route path="location" element={<LocationPage />} />
            <Route path="compte" element={<ComptePage />} />
            <Route path="*" element={<Navigate to="/espace/stations" replace />} />
          </Route>

          {/* Anciennes adresses */}
          <Route path="/abonne/*" element={<Navigate to="/espace/stations" replace />} />
          <Route path="/occasionnel/*" element={<Navigate to="/espace/stations" replace />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
