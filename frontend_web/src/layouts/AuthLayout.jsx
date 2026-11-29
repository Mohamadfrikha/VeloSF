import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/ui/Logo';

/**
 * Carte scindée des maquettes d'authentification : panneau bleu nuit à
 * gauche (accroche + vélo), formulaire sur fond blanc à droite.
 */
export const AuthLayout = ({ heading, text, children }) => (
  <div className="flex min-h-screen items-center justify-center bg-page px-0 sm:px-6 sm:py-10 lg:py-16">
    <div
      className="grid w-full max-w-[1160px] overflow-hidden bg-white shadow-card sm:rounded-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]"
    >
      <aside
        className="relative flex flex-col overflow-hidden px-7 pb-0 pt-8 text-white sm:px-12 sm:pt-12"
        style={{
          background:
            'radial-gradient(ellipse 70% 45% at 50% 68%, rgba(46,204,113,0.32), transparent 70%), linear-gradient(180deg, #1e2943 0%, #1a2738 55%, #13232f 100%)',
        }}
      >
        <Logo tone="light" size="lg" />
        <h1 className="mt-10 max-w-md whitespace-pre-line text-[26px] font-bold leading-tight sm:mt-16 sm:text-[34px]">
          {heading}
        </h1>
        {text && <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">{text}</p>}
        <div className="mt-6 hidden flex-1 items-end justify-center pb-10 lg:flex">
          <img src="/images/bike-hero.webp" alt="" className="w-full max-w-[440px]" />
        </div>
        <div className="h-8 lg:hidden" />
      </aside>

      <main className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16 lg:py-14">
        <div className="mx-auto w-full max-w-[504px]">
          {children}
          <p className="mt-6 text-center text-xs text-ink-muted">
            © {new Date().getFullYear()} VéloSf ·{' '}
            <Link to="/#aide" className="hover:text-ink">
              Aide
            </Link>{' '}
            ·{' '}
            <Link to="/#confidentialite" className="hover:text-ink">
              Confidentialité
            </Link>
          </p>
        </div>
      </main>
    </div>
  </div>
);
