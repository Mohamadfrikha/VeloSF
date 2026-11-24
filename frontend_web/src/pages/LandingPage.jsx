import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { stationService } from '../services/stationService';
import { veloService } from '../services/veloService';
import { useAuth } from '../context/AuthContext';
import {
  Bike,
  MapPin,
  ShieldCheck,
  Zap,
  Clock,
  ArrowRight,
  CheckCircle2,
  Phone,
  Mail,
  ChevronRight,
  CreditCard,
  Sparkles,
  Compass,
} from 'lucide-react';

export const LandingPage = () => {
  const { isAuthenticated, role, getHomeRoute } = useAuth();
  const navigate = useNavigate();

  const [stations, setStations] = useState([]);
  const [velos, setVelos] = useState([]);
  const [activeStationIndex, setActiveStationIndex] = useState(0);

  useEffect(() => {
    // Fetch live public data from FastAPI backend
    Promise.allSettled([
      stationService.getAll(),
      veloService.getAll(),
    ]).then(([stRes, vlRes]) => {
      if (stRes.status === 'fulfilled') setStations(stRes.value || []);
      if (vlRes.status === 'fulfilled') setVelos(vlRes.value || []);
    });
  }, []);

  const dispoCount = velos.filter((v) => v.etat === 'DISPONIBLE').length;

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-brand-500 selection:text-white">
      {/* 1. Header / Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          {/* Logo Figma */}
          <Link to="/" className="flex items-center gap-3">
            <img src="/images/logo-white.svg" alt="VéloSF" className="h-10 w-auto" />
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-300">
            <a href="#accueil" className="hover:text-brand-400 transition-colors">
              Accueil
            </a>
            <a href="#stations" className="hover:text-brand-400 transition-colors">
              Stations Sfax
            </a>
            <a href="#tarifs" className="hover:text-brand-400 transition-colors">
              Formules & Tarifs
            </a>
            <a href="#fonctionnement" className="hover:text-brand-400 transition-colors">
              Comment ça marche
            </a>
            <a href="#contact" className="hover:text-brand-400 transition-colors">
              Contact
            </a>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <button
                onClick={() => navigate(getHomeRoute())}
                className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-brand-500/20 flex items-center gap-2"
              >
                <span>Mon Espace ({role})</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/5 font-bold text-xs transition-colors"
                >
                  Connexion
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-brand-500/25 flex items-center gap-1.5"
                >
                  <span>S'abonner</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. Hero Section (Matching Figma Image 0) */}
      <section
        id="accueil"
        className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden bg-gradient-to-b from-slate-950 via-[#0B132B] to-slate-950"
      >
        {/* Grid and Glow Background Effects */}
        <div className="absolute inset-0 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px] opacity-15" />
        <div className="absolute top-1/4 -left-40 w-96 h-96 rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 -right-40 w-96 h-96 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Big Brand Title & Bike */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse" />
                Premier Réseau de Vélopartage à Sfax
              </div>

              <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-none">
                VÉLO<span className="text-brand-500">SF</span>
              </h1>

              <p className="text-xl font-bold text-slate-300">
                Vélo pour Tout le Grand Sfax.
              </p>

              <p className="text-slate-400 text-sm leading-relaxed max-w-lg">
                Circulez librement, évitez les embouteillages et adoptez un mode de déplacement
                sain, écologique et économique à travers tout le réseau de stations de Sfax.
              </p>

              {/* Action Buttons */}
              <div className="pt-4 flex flex-wrap items-center gap-4">
                <Link
                  to="/register"
                  className="px-6 py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-400 text-slate-950 font-black text-sm shadow-xl shadow-brand-500/25 transition-all flex items-center gap-2 transform hover:-translate-y-0.5"
                >
                  <span>Souscrire un Abonnement</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <a
                  href="#stations"
                  className="px-6 py-3.5 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold text-sm border border-white/10 backdrop-blur-sm transition-all"
                >
                  Voir les Stations ({stations.length || '15+'})
                </a>
              </div>

              {/* Bike Illustration */}
              <div className="pt-6">
                <img
                  src="/images/bike_ebike_sport.png"
                  alt="VéloSF Vélo Sport"
                  className="w-full max-w-md object-contain drop-shadow-[0_20px_30px_rgba(16,185,129,0.15)] filter brightness-95"
                />
              </div>
            </div>

            {/* Right Column: Sfax Network Map & Station Pin (Matching Figma Image 0) */}
            <div className="lg:col-span-6 relative">
              <div className="relative rounded-3xl bg-slate-900/90 border border-slate-800 p-6 shadow-2xl overflow-hidden">
                {/* Visual Constellation Map Representation */}
                <div className="relative h-96 w-full rounded-2xl bg-gradient-to-tr from-slate-950 to-slate-900 overflow-hidden flex items-center justify-center border border-slate-800/80">
                  {/* Map Grid and Route Curves */}
                  <svg
                    className="absolute inset-0 w-full h-full opacity-60"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#10B981" stopOpacity="0.8" />
                        <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.3" />
                      </linearGradient>
                    </defs>

                    {/* Network Lines connecting Sfax hubs */}
                    <path
                      d="M 60 280 Q 140 180 220 160 T 380 90 T 480 140"
                      stroke="url(#lineGrad)"
                      strokeWidth="2.5"
                      fill="none"
                      strokeDasharray="4 2"
                    />
                    <path
                      d="M 120 320 Q 220 250 320 220 T 420 270"
                      stroke="#10B981"
                      strokeWidth="2"
                      fill="none"
                      opacity="0.4"
                    />
                    <path
                      d="M 220 160 L 220 320 L 340 340"
                      stroke="#64748B"
                      strokeWidth="1.5"
                      fill="none"
                      opacity="0.3"
                    />

                    {/* Station Nodes */}
                    <circle cx="60" cy="280" r="6" fill="#10B981" />
                    <circle cx="140" cy="210" r="5" fill="#3B82F6" />
                    <circle cx="220" cy="160" r="8" fill="#10B981" />
                    <circle cx="320" cy="220" r="5" fill="#10B981" />
                    <circle cx="380" cy="90" r="7" fill="#10B981" />
                    <circle cx="480" cy="140" r="6" fill="#F59E0B" />
                    <circle cx="220" cy="320" r="5" fill="#10B981" />
                  </svg>

                  {/* Active Selected Station Callout Badge (as in Figma) */}
                  <div className="absolute top-8 right-8 z-20 bg-slate-900/95 border border-brand-500/40 rounded-2xl p-4 shadow-xl backdrop-blur-md max-w-xs animate-pulse-subtle">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-7 h-7 rounded-lg bg-brand-500/20 flex items-center justify-center text-brand-400">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-white">
                          {stations[0]?.nom || 'Station Bab Diwan'}
                        </h4>
                        <p className="text-[10px] text-slate-400">
                          {stations[0]?.lieu || 'Centre Ville Sfax'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800">
                      <span className="text-slate-400">Vélos disponibles :</span>
                      <span className="font-bold text-brand-400">
                        8 / {stations[0]?.capacite || 15} bornes
                      </span>
                    </div>
                  </div>

                  {/* Distance / Route Indicator Badge */}
                  <div className="absolute bottom-6 left-6 z-20 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700 text-xs text-slate-300">
                    <Compass className="w-4 h-4 text-brand-400" />
                    <span>Réseau actif en direct • Sfax</span>
                  </div>
                </div>

                {/* Live Fleet Quick Status */}
                <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="text-lg font-black text-brand-400">
                      {stations.length || '8'}
                    </span>
                    <span className="block text-[11px] font-semibold text-slate-400">
                      Stations Ouvertes
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="text-lg font-black text-emerald-400">
                      {dispoCount || '45'}
                    </span>
                    <span className="block text-[11px] font-semibold text-slate-400">
                      Vélos Prêts
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="text-lg font-black text-blue-400">24/7</span>
                    <span className="block text-[11px] font-semibold text-slate-400">
                      Libre-Service
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Live Statistics Bar */}
      <section className="py-10 bg-slate-900/50 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <p className="text-3xl font-black text-brand-400">100%</p>
              <p className="text-xs text-slate-400 font-semibold mt-1">Écologique & Zéro Émission</p>
            </div>
            <div>
              <p className="text-3xl font-black text-white">15 min</p>
              <p className="text-xs text-slate-400 font-semibold mt-1">Temps Moyen de Trajet</p>
            </div>
            <div>
              <p className="text-3xl font-black text-brand-400">0.500 TND</p>
              <p className="text-xs text-slate-400 font-semibold mt-1">Tarif Étudiant / Heure</p>
            </div>
            <div>
              <p className="text-3xl font-black text-white">NFC & QR</p>
              <p className="text-xs text-slate-400 font-semibold mt-1">Déverrouillage Instantané</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Comment ça marche */}
      <section id="fonctionnement" className="py-20 max-w-7xl mx-auto px-6">
        <div className="text-center max-w-xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-bold text-brand-400 uppercase tracking-widest">
            Simplicité & Rapidité
          </span>
          <h2 className="text-3xl font-black text-white">Comment ça marche ?</h2>
          <p className="text-slate-400 text-sm">
            En 4 étapes simples, profitez d’un vélo où vous voulez, quand vous voulez.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Trouvez une Station',
              desc: 'Consultez la carte en direct pour repérer la borne la plus proche.',
              icon: MapPin,
            },
            {
              step: '02',
              title: 'Déverrouillez le Vélo',
              desc: 'Passez votre carte d’abonnement ou scannez le QR code de la borne.',
              icon: Zap,
            },
            {
              step: '03',
              title: 'Pédalez en Liberté',
              desc: 'Profitez de vos déplacements à travers les pistes cyclables de Sfax.',
              icon: Bike,
            },
            {
              step: '04',
              title: 'Déposez & Validez',
              desc: 'Raccrochez le vélo à n’importe quelle borne disponible du réseau.',
              icon: ShieldCheck,
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-brand-500/50 transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-6">
                <span className="text-2xl font-black text-brand-500/40">{item.step}</span>
                <div className="p-3 rounded-xl bg-brand-500/10 text-brand-400">
                  <item.icon className="w-5 h-5" />
                </div>
              </div>
              <div>
                <h4 className="text-base font-bold text-white mb-2">{item.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Formules d'Abonnement (with strict subscription trigger) */}
      <section id="tarifs" className="py-20 bg-slate-900/60 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold text-brand-400 uppercase tracking-widest">
              Tarifs Transparents
            </span>
            <h2 className="text-3xl font-black text-white">Nos Formules d'Abonnement</h2>
            <p className="text-slate-400 text-sm">
              Choisissez la formule adaptée à votre rythme de vie à Sfax.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Formule 1: Pass Occasionnel */}
            <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col justify-between hover:border-slate-700 transition-all">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Visiteurs & Trajets Ponctuels
                </span>
                <h3 className="text-xl font-black text-white">Pass Occasionnel</h3>
                <div className="mt-4 mb-6">
                  <span className="text-3xl font-black text-white">10.000</span>
                  <span className="text-xs text-slate-400 font-bold ml-1">TND / pass</span>
                </div>
                <ul className="space-y-3 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-400" />
                    <span>Carte temporaire valable 72h</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-400" />
                    <span>Solde de départ pré-chargé 10 TND</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-400" />
                    <span>Accès à tous les vélos classiques</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-800">
                <Link
                  to="/register?type=OCCASIONNEL"
                  className="w-full block text-center py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors"
                >
                  Prendre un Pass 72h
                </Link>
              </div>
            </div>

            {/* Formule 2: Abonnement Annuel (Vedette) */}
            <div className="relative p-8 rounded-3xl bg-gradient-to-b from-brand-950/80 to-slate-900 border-2 border-brand-500 shadow-2xl flex flex-col justify-between">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-brand-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                Le Plus Populaire
              </div>

              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-brand-400 block mb-2">
                  Résidents & Quotidien Sfax
                </span>
                <h3 className="text-xl font-black text-white">Abonnement Annuel</h3>
                <div className="mt-4 mb-6">
                  <span className="text-4xl font-black text-white">50.000</span>
                  <span className="text-xs text-slate-400 font-bold ml-1">TND / an</span>
                </div>
                <ul className="space-y-3 text-xs text-slate-200">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-400" />
                    <span>Carte d'abonnement NFC nominative</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-400" />
                    <span>30 premières minutes de chaque trajet <strong>gratuites</strong></span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-400" />
                    <span>Accès prioritaire aux vélos électriques</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-400" />
                    <span>Application mobile & historique en direct</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-brand-500/20">
                <Link
                  to="/register?type=ANNUEL"
                  className="w-full block text-center py-3.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-slate-950 font-black text-xs transition-colors shadow-lg shadow-brand-500/30"
                >
                  Souscrire l'Abonnement Annuel
                </Link>
              </div>
            </div>

            {/* Formule 3: Pass Mensuel */}
            <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col justify-between hover:border-slate-700 transition-all">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Étudiants & Flexibilité
                </span>
                <h3 className="text-xl font-black text-white">Pass Mensuel</h3>
                <div className="mt-4 mb-6">
                  <span className="text-3xl font-black text-white">15.000</span>
                  <span className="text-xs text-slate-400 font-bold ml-1">TND / mois</span>
                </div>
                <ul className="space-y-3 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-400" />
                    <span>Sans engagement de durée</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-400" />
                    <span>20 minutes gratuites par trajet</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-400" />
                    <span>Recharge de solde instantanée</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-800">
                <Link
                  to="/register?type=MENSUEL"
                  className="w-full block text-center py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors"
                >
                  Choisir le Pass Mensuel
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Stations Preview */}
      <section id="stations" className="py-20 max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 mb-12">
          <div>
            <span className="text-xs font-bold text-brand-400 uppercase tracking-widest">
              Implantation Locale
            </span>
            <h2 className="text-3xl font-black text-white mt-1">Nos Stations à Sfax</h2>
          </div>
          <Link
            to="/register"
            className="text-xs font-bold text-brand-400 hover:text-brand-300 flex items-center gap-1"
          >
            <span>Prendre un abonnement pour déverrouiller</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {stations.slice(0, 8).map((st) => (
            <div
              key={st.id_station}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-brand-500/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-400">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    ACTIVE
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white">{st.nom}</h4>
                <p className="text-xs text-slate-400 mt-1">{st.lieu || 'Sfax Centre'}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">Capacité :</span>
                <span className="font-bold text-brand-400">{st.capacite} places</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Footer */}
      <footer id="contact" className="py-12 bg-slate-950 border-t border-slate-900">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img src="/images/logo-white.svg" alt="VéloSF" className="h-8 w-auto" />
            <span className="text-xs text-slate-400">
              © 2026 VéloSF. Ville de Sfax • Mobilité Durable.
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-brand-400" />
              +216 74 000 000
            </span>
            <span className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-brand-400" />
              contact@velosf.tn
            </span>
            <Link to="/login" className="hover:text-white transition-colors">
              Espace Administration & Technicien
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
