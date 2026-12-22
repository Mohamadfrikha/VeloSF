import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bell,
  Bike,
  Building2,
  ClipboardCheck,
  ClipboardList,
  House,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  PanelLeft,
  Route,
  Truck,
  UserRound,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/ui/Logo';
import { Button } from '../components/ui/Button';
import { Card, IconBadge, Notice } from '../components/ui/Display';
import { Field, PasswordInput } from '../components/ui/Form';
import { Loader } from '../components/ui/Loader';
import { utilisateursApi } from '../services/resources';
import { errorMessage } from '../api/client';
import { ROLE_LABELS, ROLES } from '../utils/constants';

const NAV = {
  RESPONSABLE: [
    { to: '/responsable', label: 'Accueil', icon: House, end: true },
    { to: '/responsable/velos', label: 'Gestion vélo', icon: Bike },
    { to: '/responsable/stations', label: 'Gestion stations', icon: MapPin },
    { to: '/responsable/fournisseurs', label: 'Fournisseurs', icon: Building2 },
    { to: '/responsable/camions', label: 'Gestion camions', icon: Truck },
    { to: '/responsable/itineraires', label: 'Itinéraires', icon: Route },
    { to: '/responsable/missions', label: 'Ordres de mission', icon: ClipboardList },
    { to: '/responsable/mouvements', label: 'Mouvements de location', icon: ArrowLeftRight },
    { to: '/responsable/reclamations', label: 'Réclamations', icon: MessageSquare },
    { to: '/responsable/techniciens', label: 'Techniciens', icon: Users },
  ],
  TECHNICIEN: [
    { to: '/technicien', label: 'Accueil', icon: House, end: true },
    { to: '/technicien/controle', label: 'Contrôle journalier', icon: ClipboardCheck },
    { to: '/technicien/reclamations', label: 'Réclamations', icon: MessageSquare },
    { to: '/technicien/missions', label: 'Ordres de mission', icon: ClipboardList },
  ],
};

const COLLAPSE_KEY = 'velosf_sidebar_collapsed';

const SidebarContent = ({ items, collapsed, onNavigate, user, role, onLogout }) => (
  <div className="flex h-full flex-col">
    <div className={`flex h-[88px] items-center ${collapsed ? 'justify-center px-2' : 'px-5'}`}>
      <Logo to={items[0].to} compact={collapsed} size={collapsed ? 'sm' : 'md'} />
    </div>

    {!collapsed && (
      <p className="px-5 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">Navigation</p>
    )}
    <nav className={`flex-1 space-y-1.5 overflow-y-auto ${collapsed ? 'px-2' : 'px-4'}`} aria-label="Navigation principale">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          title={collapsed ? label : undefined}
          className={({ isActive }) =>
            [
              'group flex h-11 items-center gap-3 rounded-xl border text-sm transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-ink/10',
              collapsed ? 'justify-center' : 'px-3',
              isActive
                ? 'border-line bg-page font-semibold text-ink'
                : 'border-transparent text-ink-muted hover:bg-page hover:text-ink',
            ].join(' ')
          }
        >
          {({ isActive }) => (
            <>
              <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-brand' : ''}`} aria-hidden="true" />
              {!collapsed && <span className="truncate">{label}</span>}
            </>
          )}
        </NavLink>
      ))}
    </nav>

    <div className={collapsed ? 'space-y-2 p-2 pb-4' : 'p-4'}>
      <div
        className={`flex items-center gap-3 rounded-xl border border-line bg-page ${collapsed ? 'justify-center p-2' : 'px-3 py-3'}`}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-ink">
          <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{user?.nomComplet || user?.email}</p>
            <p className="text-xs text-ink-muted">{ROLE_LABELS[role]}</p>
          </div>
        )}
        {!collapsed && (
          <button
            type="button"
            onClick={onLogout}
            className="rounded-lg p-2 text-ink-muted hover:bg-white hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
            title="Se déconnecter"
            aria-label="Se déconnecter"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>
      {collapsed && (
        <button
          type="button"
          onClick={onLogout}
          className="flex h-10 w-full items-center justify-center rounded-xl text-ink-muted hover:bg-page hover:text-danger"
          title="Se déconnecter"
          aria-label="Se déconnecter"
        >
          <LogOut className="h-[18px] w-[18px]" />
        </button>
      )}
    </div>
  </div>
);

const FirstLoginPasswordGate = ({ user, onCompleted, onLogout }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('Le nouveau mot de passe doit contenir au moins 8 caractères, une lettre et un chiffre.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('La confirmation ne correspond pas au nouveau mot de passe.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Choisissez un mot de passe différent du mot de passe provisoire.');
      return;
    }

    setLoading(true);
    try {
      const updated = await utilisateursApi.changePassword({
        ancien_mot_de_passe: currentPassword,
        nouveau_mot_de_passe: newPassword,
      });
      onCompleted(updated);
    } catch (err) {
      setError(errorMessage(err, 'Impossible de modifier le mot de passe.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-10">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <Logo />
          <IconBadge icon={Lock} />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-ink">Changer votre mot de passe</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Bienvenue{user?.nomComplet ? ` ${user.nomComplet}` : ''}. Lors de votre première connexion, vous devez remplacer le mot de passe provisoire reçu par email.
        </p>

        {error && <Notice tone="error" className="mt-4">{error}</Notice>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Field label="Mot de passe provisoire (reçu par email)" required>
            <PasswordInput
              icon={Lock}
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </Field>
          <Field label="Nouveau mot de passe" required hint="Minimum 8 caractères, dont une lettre et un chiffre.">
            <PasswordInput
              icon={Lock}
              autoComplete="new-password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </Field>
          <Field label="Confirmer le nouveau mot de passe" required>
            <PasswordInput
              icon={Lock}
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </Field>
          <div className="space-y-2 pt-2">
            <Button type="submit" variant="cta" size="lg" block loading={loading}>
              Enregistrer et accéder à mon espace
            </Button>
            <Button type="button" variant="secondary" block onClick={onLogout}>
              Se déconnecter
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export const StaffLayout = () => {
  const { role, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const items = NAV[role] || [];
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const [drawer, setDrawer] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [checkingProfile, setCheckingProfile] = useState(role === ROLES.TECHNICIEN);
  const bellRef = useRef(null);

  useEffect(() => localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0'), [collapsed]);
  useEffect(() => setDrawer(false), [location.pathname]);
  useEffect(() => {
    if (role !== ROLES.TECHNICIEN) {
      setProfile(null);
      setCheckingProfile(false);
      return undefined;
    }
    let alive = true;
    setCheckingProfile(true);
    utilisateursApi
      .me()
      .then((me) => {
        if (alive) setProfile(me);
      })
      .catch(() => {
        if (alive) setProfile(null);
      })
      .finally(() => {
        if (alive) setCheckingProfile(false);
      });
    return () => {
      alive = false;
    };
  }, [role, user?.id]);
  useEffect(() => {
    if (!bellOpen) return undefined;
    const close = (e) => !bellRef.current?.contains(e.target) && setBellOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [bellOpen]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  if (role === ROLES.TECHNICIEN && checkingProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-page">
        <Loader label="Vérification du compte…" />
      </div>
    );
  }

  if (role === ROLES.TECHNICIEN && profile?.doit_changer_mot_de_passe) {
    return (
      <FirstLoginPasswordGate
        user={user}
        onCompleted={(updated) => setProfile(updated)}
        onLogout={handleLogout}
      />
    );
  }

  const current =
    [...items].sort((a, b) => b.to.length - a.to.length).find((i) => location.pathname.startsWith(i.to)) || items[0];
  const CurrentIcon = current?.icon || House;

  const toggleSidebar = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) setCollapsed((c) => !c);
    else setDrawer((d) => !d);
  };

  const sidebarProps = { items, user, role, onLogout: handleLogout };

  return (
    <div className="min-h-screen bg-page">
      {/* Barre latérale (bureau) */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-30 hidden border-r border-line bg-white transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[76px]' : 'w-[280px]'
        }`}
      >
        <SidebarContent {...sidebarProps} collapsed={collapsed} />
      </aside>

      {/* Tiroir (mobile / tablette) */}
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setDrawer(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-white shadow-pop">
            <SidebarContent {...sidebarProps} collapsed={false} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className={`transition-[padding] duration-200 ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-[280px]'}`}>
        <header className="no-print sticky top-0 z-20 flex h-[72px] items-center justify-between gap-3 border-b border-line bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={toggleSidebar}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-ink hover:bg-page focus:outline-none focus-visible:ring-4 focus-visible:ring-ink/10"
              aria-label="Afficher ou masquer la navigation"
            >
              <PanelLeft className="h-[18px] w-[18px]" />
            </button>
            <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-line bg-page px-4 py-1.5 text-[15px] font-semibold text-ink">
              <CurrentIcon className="h-[18px] w-[18px] shrink-0 text-brand" aria-hidden="true" />
              <span className="truncate">{current?.label}</span>
            </span>
          </div>

          <div className="relative" ref={bellRef}>
            <button
              type="button"
              onClick={() => setBellOpen((o) => !o)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink hover:bg-page focus:outline-none focus-visible:ring-4 focus-visible:ring-ink/10"
              aria-label="Notifications"
              aria-expanded={bellOpen}
            >
              <Bell className="h-[18px] w-[18px]" />
            </button>
            {bellOpen && (
              <div className="absolute right-0 top-12 w-72 rounded-2xl border border-line bg-white p-4 shadow-pop">
                <p className="text-sm font-semibold text-ink">Notifications</p>
                <p className="mt-2 text-[13px] text-ink-muted">Aucune nouvelle notification.</p>
              </div>
            )}
          </div>
        </header>

        <main className="px-4 py-6 sm:px-8 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
