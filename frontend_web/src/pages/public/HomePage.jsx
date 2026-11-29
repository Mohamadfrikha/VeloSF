import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LogIn, MapPin } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { Button } from '../../components/ui/Button';
import { SfaxMap } from '../../components/ui/SfaxMap';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/constants';

// Centre-ville (Bab Diwan) et un point de départ au sud-ouest, pour la scène de la maquette
const CENTRE = { lat: 34.7347, lon: 10.7613 };
const DEPART = { lat: 34.7262, lon: 10.7488 };

const STEPS = [
  'Trouvez une station proche et choisissez un vélo disponible.',
  'Retirez-le avec votre carte d’adhésion ou une carte de courte durée.',
  'Roulez librement dans toute la région de Sfax.',
  'Déposez-le dans la station la plus proche de votre destination.',
];

export const HomePage = () => {
  const { isAuthenticated, role, homeRoute } = useAuth();
  const isClient = role === ROLES.ABONNE || role === ROLES.OCCASIONNEL;
  const stationsTarget = !isAuthenticated ? '/login' : isClient ? '/espace/stations' : homeRoute;

  return (
    <div className="min-h-screen bg-page">
      {/* En-tête + héros (maquette « Home ») */}
      <section className="relative overflow-hidden bg-[#1f2942] text-white">
        <div className="absolute inset-y-0 right-0 hidden w-[58%] md:block" aria-hidden="true">
          <SfaxMap
            variant="dark"
            aspect="fill"
            focus={[CENTRE, DEPART, { lat: 34.752, lon: 10.778 }, { lat: 34.722, lon: 10.738 }]}
            className="h-full w-full [mask-image:linear-gradient(to_right,transparent,black_28%)]"
          >
            {(pos) => (
              <>
                <span className="absolute -translate-x-1/2 -translate-y-1/2" style={pos(CENTRE)}>
                  <span className="block h-24 w-24 rounded-full bg-[#38bdf8]/25" />
                  <span className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#38bdf8]/60" />
                </span>
                <span
                  className="absolute -translate-y-[130%] translate-x-6 rounded-lg border border-white/15 bg-[#2a2f3a]/90 px-3 py-1.5"
                  style={pos(CENTRE)}
                >
                  <span className="block text-[10px] text-white/70">Station Sfax Centre</span>
                  <span className="block text-sm font-medium">Médina</span>
                </span>
                <MapPin
                  className="absolute h-8 w-8 -translate-x-1/2 -translate-y-full fill-[#c62f35] text-[#7f1d1d]"
                  style={pos(DEPART)}
                />
              </>
            )}
          </SfaxMap>
        </div>

        <header className="relative z-10 border-b border-white/5 bg-[#1e283f]/90">
          <div className="mx-auto flex h-[76px] max-w-[1400px] items-center justify-between px-5 sm:px-10">
            <Logo tone="light" />
            {isAuthenticated ? (
              <Button to={homeRoute} variant="outline" className="!border-brand !bg-transparent !text-white hover:!bg-white/5" icon={LogIn}>
                Mon espace
              </Button>
            ) : (
              <Button
                to="/login"
                variant="outline"
                className="!border-brand !bg-transparent !text-white hover:!bg-white/5"
                icon={LogIn}
              >
                <span className="hidden sm:inline">Se connecter / S’inscrire</span>
                <span className="sm:hidden">Connexion</span>
              </Button>
            )}
          </div>
        </header>

        <div className="relative z-10 mx-auto flex min-h-[calc(100vh-76px)] max-w-[1400px] flex-col justify-center px-5 pb-14 pt-10 sm:px-10 md:min-h-[640px]">
          <h1 className="font-display text-[88px] leading-[0.9] tracking-wide text-[#e4e4e4] sm:text-[128px] lg:text-[150px]">
            Vélo SF
          </h1>
          <img
            src="/images/bike-hero.webp"
            alt="Vélo électrique VéloSF"
            className="-mt-4 w-full max-w-[640px] sm:-mt-10 lg:max-w-[720px]"
          />
          <p className="mt-6 max-w-xl text-lg text-white sm:text-[24px] sm:leading-snug">
            Louez un vélo en libre-service dans toute la région de Sfax.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button to={stationsTarget} state={!isAuthenticated ? { from: '/espace/stations' } : undefined} variant="success" size="lg">
              Trouver une station
            </Button>
            <Button
              to="/carte-courte-duree"
              variant="outline"
              size="lg"
              className="!border-white !bg-transparent !text-white hover:!bg-white/5"
            >
              Demander une carte de courte durée
            </Button>
          </div>
        </div>
      </section>

      {/* Deux façons de rouler */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 sm:px-10 sm:py-20">
        <h2 className="text-2xl font-bold text-ink sm:text-[30px]">Deux façons de rouler</h2>
        <p className="mt-2 max-w-2xl text-[15px] text-ink-muted">
          Abonnez-vous pour vos trajets du quotidien, ou louez ponctuellement sans compte.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <article className="overflow-hidden rounded-2xl border border-line bg-white">
            <img src="/images/photos/sfax-centre.webp" alt="Avenue arborée du centre-ville de Sfax" className="h-56 w-full object-cover sm:h-64" loading="lazy" />
            <div className="p-6">
              <h3 className="text-lg font-bold text-ink">Abonné</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Votre carte d’adhésion vous donne accès à tous les vélos de toutes les stations, toute l’année.
              </p>
              <Button to="/inscription" variant="primary" className="mt-5" iconRight={ArrowRight}>
                Créer un compte abonné
              </Button>
            </div>
          </article>
          <article className="overflow-hidden rounded-2xl border border-line bg-white">
            <img src="/images/photos/station-dock.webp" alt="Vélos électriques à une borne de station" className="h-56 w-full object-cover sm:h-64" loading="lazy" />
            <div className="p-6">
              <h3 className="text-lg font-bold text-ink">Occasionnel</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Une carte de courte durée pour une sortie ou un trajet imprévu. La garantie vous est restituée au retour.
              </p>
              <Button to="/carte-courte-duree" variant="secondary" className="mt-5" iconRight={ArrowRight}>
                Demander une carte
              </Button>
            </div>
          </article>
        </div>
      </section>

      {/* Comment ça marche */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 py-16 sm:px-10 sm:py-20 md:grid-cols-2">
          <img
            src="/images/photos/sfax-bab-diwan.webp"
            alt="Bab Diwan, porte de la médina de Sfax"
            className="h-64 w-full rounded-2xl object-cover sm:h-80"
            loading="lazy"
          />
          <div>
            <h2 className="text-2xl font-bold text-ink sm:text-[30px]">Comment ça marche</h2>
            <ol className="mt-6 space-y-4 rounded-2xl bg-page p-5 sm:p-6">
              {STEPS.map((step, i) => (
                <li key={step} className="flex items-start gap-4 text-[15px] text-ink">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <footer id="confidentialite" className="bg-[#1e283f] text-white/70">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 py-10 text-xs sm:px-10 md:flex-row md:items-end md:justify-between">
          <div>
            <Logo tone="light" />
            <p className="mt-4">© {new Date().getFullYear()} VéloSf · Vélos en libre-service à Sfax</p>
          </div>
          <p id="aide" className="max-w-xl leading-relaxed md:text-right">
            Carte : © contributeurs{' '}
            <a className="underline hover:text-white" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
              OpenStreetMap
            </a>{' '}
            (ODbL). Photos Wikimedia Commons : « Bab Diwan, Sfax » par upyernoz (CC BY 2.0), « Sfax centre » par Jaume Ollé
            (CC BY 3.0), « Bike Share Toronto Electric Dock » par Isaacberman (CC0).{' '}
            <Link to="/login" className="underline hover:text-white">
              Espace personnel
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
};
