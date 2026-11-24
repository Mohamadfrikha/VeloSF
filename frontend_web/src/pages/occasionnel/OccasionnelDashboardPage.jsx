import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { VeloCard } from '../../components/velos/VeloCard';
import { useAuth } from '../../context/AuthContext';
import { veloService } from '../../services/veloService';
import { stationService } from '../../services/stationService';
import { locationService } from '../../services/locationService';
import { formatCurrency } from '../../utils/formatters';
import { Link } from 'react-router-dom';
import { CreditCard, Sparkles, MapPin, ArrowRight, CheckCircle2 } from 'lucide-react';

export const OccasionnelDashboardPage = () => {
  const { user } = useAuth();
  const [velos, setVelos] = useState([]);
  const [stations, setStations] = useState([]);

  useEffect(() => {
    Promise.allSettled([veloService.getAll(), stationService.getAll()]).then(
      ([vl, st]) => {
        if (vl.status === 'fulfilled') setVelos(vl.value || []);
        if (st.status === 'fulfilled') setStations(st.value || []);
      }
    );
  }, []);

  const handleRent = async (velo) => {
    try {
      await locationService.louer({
        id_utilisateur: 1,
        id_velo: velo.id_velo,
        duree_prevue_heures: 1,
      });
      alert(`Vélo #${velo.id_velo} déverrouillé avec votre Pass Occasionnel !`);
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Échec de location'}`);
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        title="Espace Utilisateur Occasionnel"
        subtitle="Accès temporaire au réseau de vélopartage de Sfax"
      />

      <div className="p-8 max-w-7xl mx-auto w-full space-y-8">
        {/* Pass info & Upgrade Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 text-white shadow-xl flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-md border border-amber-400/20">
                  Pass Temporaire 72h
                </span>
                <h4 className="text-xl font-black mt-2">Accès Découverte Sfax</h4>
              </div>
              <CreditCard className="w-6 h-6 text-amber-400" />
            </div>

            <div className="my-4">
              <span className="text-xs text-slate-400 block">Solde Découverte restant</span>
              <span className="text-3xl font-black text-white">10.000 TND</span>
            </div>

            <div className="text-[11px] text-slate-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Valable sur toutes les stations du réseau</span>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-2.5 py-1 rounded-md">
                Économisez plus avec un Abonnement
              </span>
              <h3 className="text-lg font-black text-slate-900 mt-2">
                Passez à l'Abonnement Annuel VéloSF !
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Les résidents de Sfax bénéficient des 30 premières minutes offertes à chaque trajet, d'une carte NFC physique et d'un accès prioritaire.
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-sm font-black text-slate-800">Seulement 50 TND / an</span>
              <Link
                to="/register?type=ANNUEL"
                className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-500/20 flex items-center gap-1.5"
              >
                <span>Souscrire</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Available bikes */}
        <div>
          <h3 className="text-lg font-black text-slate-800 mb-4">
            Vélos Disponibles Immédiatement
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {velos
              .filter((v) => v.etat === 'DISPONIBLE')
              .slice(0, 4)
              .map((velo) => (
                <VeloCard
                  key={velo.id_velo}
                  velo={velo}
                  stationName={stations.find((s) => s.id_station === velo.id_station)?.nom}
                  onRent={handleRent}
                />
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
