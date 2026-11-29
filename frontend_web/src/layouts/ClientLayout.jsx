import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Bike, MapPin, UserRound } from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { to: '/espace/stations', label: 'Stations', icon: MapPin },
  { to: '/espace/location', label: 'Location', icon: Bike },
  { to: '/espace/compte', label: 'Compte', icon: UserRound },
];

const tabClass = (isActive) =>
  `flex flex-col items-center justify-center gap-1 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/20 ${
    isActive ? 'font-semibold text-ink' : 'text-ink-muted hover:text-ink'
  }`;

/** Coquille de l'espace client (maquettes mobiles 13 → 17). */
export const ClientShell = ({ children, showTabs = true }) => {
  const { isAuthenticated } = useAuth();
  const tabs = showTabs && isAuthenticated;
  return (
    <div className="min-h-screen bg-page">
      <header className="sticky top-0 z-20 bg-page/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[76px] max-w-5xl items-center justify-between px-5">
          <Logo to={isAuthenticated ? '/espace/stations' : '/'} />
          {tabs && (
            <nav className="hidden items-center gap-1 rounded-xl border border-line bg-white p-1 md:flex" aria-label="Espace client">
              {TABS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm transition-colors ${
                      isActive ? 'bg-page font-semibold text-ink' : 'text-ink-muted hover:text-ink'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`h-4 w-4 ${isActive ? 'text-brand' : ''}`} aria-hidden="true" />
                      {label}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          )}
          <Link
            to={isAuthenticated ? '/espace/compte' : '/login'}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/30"
            aria-label={isAuthenticated ? 'Mon compte' : 'Se connecter'}
          >
            <UserRound className="h-5 w-5" />
          </Link>
        </div>
      </header>

      <main className={`mx-auto max-w-5xl px-5 pt-2 ${tabs ? 'pb-28 md:pb-12' : 'pb-12'}`}>{children}</main>

      {tabs && (
        <nav
          className="fixed inset-x-0 bottom-0 z-20 grid h-[76px] grid-cols-3 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
          aria-label="Espace client"
        >
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => tabClass(isActive)}>
              {({ isActive }) => (
                <>
                  <Icon className={`h-[22px] w-[22px] ${isActive ? 'text-brand' : ''}`} aria-hidden="true" />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
};

export const ClientLayout = () => (
  <ClientShell>
    <Outlet />
  </ClientShell>
);

/** Titre de page de l'espace client. */
export const ClientTitle = ({ title, subtitle }) => (
  <div className="mb-5">
    <h1 className="text-[26px] font-bold leading-tight text-ink">{title}</h1>
    {subtitle && <p className="mt-1.5 text-[15px] text-ink-muted">{subtitle}</p>}
  </div>
);
