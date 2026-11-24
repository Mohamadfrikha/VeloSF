import React from 'react';
import { UserCheck, LogOut, Bike } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export const Navbar = ({ title, subtitle }) => {
  const { role, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="h-20 bg-white border-b border-slate-100 px-8 flex items-center justify-between sticky top-0 z-30">
      <div>
        <h1 className="text-xl font-black text-slate-800 tracking-tight">{title}</h1>
        {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-4">
        {/* Dynamic Role Badge */}
        <div className="flex items-center gap-2 bg-slate-100/80 px-3 py-1.5 rounded-xl border border-slate-200">
          <UserCheck className="w-4 h-4 text-brand-600" />
          <span className="text-xs font-black uppercase text-slate-800 tracking-wide">
            {role || 'INVITÉ'}
          </span>
        </div>

        {/* User Avatar */}
        <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-brand-400 text-white font-bold text-sm flex items-center justify-center shadow-sm">
            {user?.prenom?.[0] || user?.username?.[0] || 'U'}
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-bold text-slate-800 leading-tight">
              {user?.prenom} {user?.nom}
            </p>
            <p className="text-[10px] text-slate-400 leading-tight">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Déconnexion"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
