import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/common/Navbar';
import { StatCard } from '../components/common/StatCard';
import { VeloCard } from '../components/velos/VeloCard';
import { StationCard } from '../components/stations/StationCard';
import { veloService } from '../services/veloService';
import { stationService } from '../services/stationService';
import { locationService } from '../services/locationService';
import { reparationService } from '../services/reparationService';
import { Bike, MapPin, Clock, Wrench, ShieldAlert, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const DashboardPage = () => {
  const [velos, setVelos] = useState([]);
  const [stations, setStations] = useState([]);
  const [locations, setLocations] = useState([]);
  const [reparations, setReparations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [velosData, stationsData, locationsData, reparationsData] = await Promise.allSettled([
        veloService.getAll(),
        stationService.getAll(),
        locationService.getAll(),
        reparationService.getAll(),
      ]);

      if (velosData.status === 'fulfilled') setVelos(velosData.value);
      if (stationsData.status === 'fulfilled') setStations(stationsData.value);
      if (locationsData.status === 'fulfilled') setLocations(locationsData.value);
      if (reparationsData.status === 'fulfilled') setReparations(reparationsData.value);
    } catch (err) {
      console.error('Error loading dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  const dispoCount = velos.filter((v) => v.etat === 'DISPONIBLE').length;
  const loueCount = velos.filter((v) => v.etat === 'LOUE').length;
  const panneCount = velos.filter((v) => v.etat === 'EN_PANNE').length;
  const activeStations = stations.filter((s) => s.etat === 'ACTIVE').length;

  return (
    <div className="flex-1 min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        title="Tableau de Bord"
        subtitle="Supervision en temps réel du réseau de vélos en libre-service à Sfax"
      />

      <div className="p-8 max-w-7xl mx-auto w-full space-y-8">
        {/* Hero Banner with Figma artwork */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white shadow-xl">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:16px_16px]" />
          <div className="relative z-10 p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-brand-500/20 text-brand-400 border border-brand-500/30">
                <span className="w-2 h-2 rounded-full bg-brand-400 animate-ping" />
                Réseau VéloSF Sfax Actif
              </span>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-tight">
                Mobilité Urbaine Écologique & Intelligente
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                Gérez facilement la flotte de vélos, suivez les stations réparties sur Sfax et assurez le rééquilibrage en temps réel avec une efficacité optimale.
              </p>
              <div className="pt-2 flex items-center gap-4">
                <Link
                  to="/velos"
                  className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-lg shadow-brand-500/30 transition-all flex items-center gap-2"
                >
                  <span>Explorer la Flotte</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/stations"
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs backdrop-blur-sm transition-all"
                >
                  Stations Sfax
                </Link>
              </div>
            </div>

            <div className="hidden lg:block w-72 h-44 relative">
              <img
                src="/images/velosf_hero.png"
                alt="VéloSF"
                className="w-full h-full object-contain drop-shadow-2xl rounded-2xl"
              />
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            title="Total Flotte Vélos"
            value={velos.length}
            subtitle={`${dispoCount} prêts à être loués`}
            icon={Bike}
            color="emerald"
          />
          <StatCard
            title="Locations Actives"
            value={loueCount}
            subtitle={`${locations.length} locations au total`}
            icon={Clock}
            color="blue"
          />
          <StatCard
            title="Stations Ouvertes"
            value={activeStations}
            subtitle={`sur ${stations.length} stations enregistrées`}
            icon={MapPin}
            color="purple"
          />
          <StatCard
            title="Vélos en Panne"
            value={panneCount}
            subtitle={`${reparations.filter(r => r.etat !== 'TERMINEE').length} tickets ouverts`}
            icon={Wrench}
            color="amber"
          />
        </div>

        {/* Real Bike Fleet Showcase */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-lg font-black text-slate-800">Aperçu des Vélos Disponibles</h3>
              <p className="text-xs text-slate-400">Chaque vélo dispose de sa fiche visuelle détaillée</p>
            </div>
            <Link
              to="/velos"
              className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              <span>Voir toute la flotte ({velos.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {velos.slice(0, 4).map((v) => (
              <VeloCard
                key={v.id_velo}
                velo={v}
                stationName={stations.find((s) => s.id_station === v.id_station)?.nom}
              />
            ))}
          </div>
        </div>

        {/* Stations Overview */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-lg font-black text-slate-800">État des Stations à Sfax</h3>
              <p className="text-xs text-slate-400">Taux de remplissage et bornes de stationnement</p>
            </div>
            <Link
              to="/stations"
              className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              <span>Toutes les stations ({stations.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {stations.slice(0, 3).map((st) => (
              <StationCard
                key={st.id_station}
                station={st}
                velosCount={velos.filter((v) => v.id_station === st.id_station).length}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
