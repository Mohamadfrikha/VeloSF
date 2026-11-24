import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Bike,
  MapPin,
  Clock,
  Wrench,
  Truck,
  CreditCard,
  LogOut,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/constants';

export const Sidebar = () => {
  const { role, user, logout, isResponsable, isTechnicien, isAbonne, isOccasionnel } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Role-specific navigation items
  let navItems = [];

  if (isResponsable) {
    navItems = [
      { name: 'Tableau de bord', to: '/responsable/dashboard', icon: LayoutDashboard },
      { name: 'Gestion Vélos', to: '/responsable/velos', icon: Bike },
      { name: 'Stations Sfax', to: '/responsable/stations', icon: MapPin },
      { name: 'Locations & Retours', to: '/responsable/locations', icon: Clock },
      { name: 'Atelier & Réparations', to: '/responsable/reparations', icon: Wrench },
      { name: 'Missions Régulation', to: '/responsable/missions', icon: Truck },
      { name: 'Cartes & Abonnements', to: '/responsable/cartes', icon: CreditCard },
    ];
  } else if (isTechnicien) {
    navItems = [
      { name: 'Atelier Technicien', to: '/technicien/dashboard', icon: LayoutDashboard },
      { name: 'Ordres de Réparation', to: '/technicien/reparations', icon: Wrench },
      { name: 'Missions Camion', to: '/technicien/missions', icon: Truck },
      { name: 'Parc Vélos', to: '/technicien/velos', icon: Bike },
    ];
  } else if (isAbonne) {
    navItems = [
      { name: 'Mon Espace', to: '/abonne/dashboard', icon: LayoutDashboard },
      { name: 'Stations Proches', to: '/abonne/stations', icon: MapPin },
      { name: 'Réserver un Vélo', to: '/abonne/velos', icon: Bike },
      { name: 'Historique Trajets', to: '/abonne/trajets', icon: Clock },
    ];
  } else {
    // Occasionnel
    navItems = [
      { name: 'Pass Occasionnel', to: '/occasionnel/dashboard', icon: LayoutDashboard },
      { name: 'Stations Sfax', to: '/occasionnel/stations', icon: MapPin },
      { name: 'Vélos Disponibles', to: '/occasionnel/velos', icon: Bike },
    ];
  }

  return (
    <aside className="w-64 bg-white border-r border-slate-100 flex flex-col justify-between h-screen sticky top-0 flex-shrink-0">
      <div>
        {/* Brand with Figma logo */}
        <div className="h-20 flex items-center px-6 border-b border-slate-100">
          <NavLink to="/" className="flex items-center gap-2">
            <img src="/images/logo.svg" alt="VéloSF" className="h-9 w-auto" />
          </NavLink>
        </div>

        {/* Navigation items */}
        <nav className="p-4 space-y-1.5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 shadow-sm shadow-brand-500/10'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`
              }
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              <span>{item.name}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* User Session & Logout */}
      <div className="p-4 border-t border-slate-100 m-2 space-y-2">
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
            <span className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-brand-500" /> Rôle
            </span>
            <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
          </div>
          <p className="text-xs font-black text-slate-900 uppercase tracking-wide truncate">
            {role || 'NON CONNECTÉ'}
          </p>
          <p className="text-[10px] text-slate-400 truncate mt-0.5">
            {user?.email || user?.username || 'Keycloak OIDC'}
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Déconnexion</span>
        </button>
      </div>
    </aside>
  );
};
