import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { VeloCard } from '../../components/velos/VeloCard';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';
import { veloService } from '../../services/veloService';
import { stationService } from '../../services/stationService';
import { locationService } from '../../services/locationService';
import { carteService } from '../../services/carteService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  CreditCard,
  QrCode,
  Plus,
  Bike,
  Clock,
  RotateCcw,
  CheckCircle2,
  MapPin,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

export const AbonneDashboardPage = () => {
  const { user } = useAuth();
  const [velos, setVelos] = useState([]);
  const [stations, setStations] = useState([]);
  const [locations, setLocations] = useState([]);
  const [cartes, setCartes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Recharge Modal
  const [isRechargeModalOpen, setIsRechargeModalOpen] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState(10);

  // Return modal
  const [activeLocation, setActiveLocation] = useState(null);
  const [selectedReturnStation, setSelectedReturnStation] = useState('');
  const [isReturning, setIsReturning] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [vlData, stData, lcData, crData] = await Promise.all([
        veloService.getAll(),
        stationService.getAll(),
        locationService.getAll(),
        carteService.getAll(),
      ]);

      setVelos(vlData || []);
      setStations(stData || []);
      setLocations(lcData || []);
      setCartes(crData || []);

      // Check if user has an active ongoing rental (date_fin is null)
      const current = (lcData || []).find((l) => !l.date_fin);
      setActiveLocation(current || null);
      if (stData && stData.length > 0) {
        setSelectedReturnStation(stData[0].id_station);
      }
    } catch (err) {
      console.error('Error fetching abonne dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  const myCard = cartes[0] || {
    id_carte: 1,
    solde: 35.5,
    type_abonnement: 'ANNUEL',
    date_expiration: '2026-12-31',
  };

  const handleRecharge = async () => {
    try {
      const newSolde = (myCard.solde || 0) + parseFloat(rechargeAmount);
      await carteService.update(myCard.id_carte, {
        ...myCard,
        solde: newSolde,
      });
      alert(`Solde rechargé de ${formatCurrency(rechargeAmount)} avec succès !`);
      setIsRechargeModalOpen(false);
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Échec du rechargement'}`);
    }
  };

  const handleReturnBike = async () => {
    if (!activeLocation) return;
    try {
      setIsReturning(true);
      await locationService.restituer({
        id_location: activeLocation.id_location,
        id_station_retour: parseInt(selectedReturnStation),
      });
      alert('Vélo restitué avec succès à la station !');
      setActiveLocation(null);
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Échec de la restitution'}`);
    } finally {
      setIsReturning(false);
    }
  };

  const handleRentBike = async (velo) => {
    try {
      await locationService.louer({
        id_utilisateur: 1,
        id_velo: velo.id_velo,
        duree_prevue_heures: 2,
      });
      alert(`Vélo #${velo.id_velo} déverrouillé avec succès ! Bon trajet.`);
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Impossible de louer ce vélo'}`);
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        title="Mon Espace Abonné VéloSF"
        subtitle={`Bienvenue ${user?.prenom || 'Ali'} ${user?.nom || 'Kammoun'} • Abonnement Annuel Actif`}
      />

      <div className="p-8 max-w-7xl mx-auto w-full space-y-8">
        {/* Top: Digital Card & Active Rental Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Digital NFC Card (Matching Figma mockup) */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl p-6 bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white shadow-xl flex flex-col justify-between h-64 overflow-hidden border border-slate-700/60">
              <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-brand-500/15 blur-2xl pointer-events-none" />

              <div className="flex items-start justify-between relative z-10">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-brand-500/20 flex items-center justify-center text-brand-400">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-black tracking-wider uppercase text-brand-400">
                      VéloSF Pass Annuel
                    </span>
                    <p className="text-[10px] text-slate-400">Carte NFC Nominative</p>
                  </div>
                </div>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  ACTIVE
                </span>
              </div>

              {/* Card Chip & QR Code */}
              <div className="flex items-center justify-between relative z-10">
                <div className="w-11 h-8 rounded-md bg-gradient-to-tr from-amber-400 to-amber-200 shadow-inner border border-amber-300 flex items-center justify-center">
                  <div className="w-7 h-5 border border-amber-600/30 rounded-sm" />
                </div>
                <div className="flex items-center gap-2 bg-slate-950/60 px-3 py-1.5 rounded-xl border border-white/10">
                  <QrCode className="w-5 h-5 text-brand-400" />
                  <span className="text-[10px] font-mono text-slate-300">NFC-4091</span>
                </div>
              </div>

              {/* Solde & Recharge button */}
              <div className="flex items-end justify-between border-t border-white/10 pt-4 relative z-10">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block font-semibold">
                    Solde Disponible
                  </span>
                  <span className="text-2xl font-black text-white tracking-tight">
                    {formatCurrency(myCard.solde)}
                  </span>
                </div>
                <button
                  onClick={() => setIsRechargeModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-brand-500/20 flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Recharger</span>
                </button>
              </div>
            </div>
          </div>

          {/* Active Rental or Start Rental CTA */}
          <div className="lg:col-span-7">
            {activeLocation ? (
              <div className="bg-white rounded-3xl p-6 border-2 border-brand-500 shadow-xl flex flex-col justify-between h-64">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center text-brand-600 animate-bounce">
                      <Bike className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-2 py-0.5 rounded-md">
                        Trajet en Cours
                      </span>
                      <h4 className="text-lg font-black text-slate-900 mt-1">
                        Vélo #{activeLocation.id_velo} déverrouillé
                      </h4>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 font-semibold">
                    Début : {formatDate(activeLocation.date_debut)}
                  </span>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Restituer à la station :
                    </label>
                    <select
                      value={selectedReturnStation}
                      onChange={(e) => setSelectedReturnStation(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      {stations.map((st) => (
                        <option key={st.id_station} value={st.id_station}>
                          {st.nom} ({st.lieu})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={handleReturnBike}
                    disabled={isReturning}
                    className="px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-bold text-xs shadow-md shadow-brand-500/20 flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{isReturning ? 'Restitution...' : 'Restituer le Vélo'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-3xl p-8 text-white shadow-xl flex flex-col justify-between h-64">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold backdrop-blur-sm mb-3">
                    <Sparkles className="w-3.5 h-3.5" /> Prêt pour un trajet à Sfax
                  </span>
                  <h3 className="text-2xl font-black">Aucune location en cours</h3>
                  <p className="text-emerald-100 text-xs mt-2 max-w-md leading-relaxed">
                    Déverrouillez instantanément n'importe quel vélo disponible ci-dessous avec votre carte d'abonnement annuelle. Vos 30 premières minutes sont toujours gratuites !
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs font-bold text-emerald-100">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>30 minutes gratuites par trajet incluses</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section: Available Bikes ready to be unlocked */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-lg font-black text-slate-800">Vélos Disponibles près de vous</h3>
              <p className="text-xs text-slate-400">Sélectionnez un vélo pour le déverrouiller immédiatement</p>
            </div>
            <span className="text-xs font-bold text-brand-600">
              {velos.filter((v) => v.etat === 'DISPONIBLE').length} vélos prêts
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {velos
              .filter((v) => v.etat === 'DISPONIBLE')
              .slice(0, 4)
              .map((v) => (
                <VeloCard
                  key={v.id_velo}
                  velo={v}
                  stationName={stations.find((s) => s.id_station === v.id_station)?.nom}
                  onRent={handleRentBike}
                />
              ))}
          </div>
        </div>

        {/* Section: My Trip History */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-4">
          <h3 className="text-base font-black text-slate-800">Mes Derniers Trajets</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold tracking-wider border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4">N° Trajet</th>
                  <th className="px-6 py-4">Vélo</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Montant Débité</th>
                  <th className="px-6 py-4">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {locations.slice(0, 5).map((loc) => (
                  <tr key={loc.id_location} className="hover:bg-slate-50/80">
                    <td className="px-6 py-3.5 font-bold text-slate-900">#{loc.id_location}</td>
                    <td className="px-6 py-3.5 font-bold text-brand-600">Vélo #{loc.id_velo}</td>
                    <td className="px-6 py-3.5 text-slate-500">{formatDate(loc.date_debut)}</td>
                    <td className="px-6 py-3.5 font-black text-slate-900">
                      {formatCurrency(loc.montant_total || 0)}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        TERMINÉ
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recharge Modal */}
      <Modal
        isOpen={isRechargeModalOpen}
        onClose={() => setIsRechargeModalOpen(false)}
        title="Recharger ma Carte VéloSF"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Sélectionnez un montant à créditer sur votre carte #{myCard.id_carte}.
          </p>

          <div className="grid grid-cols-4 gap-2">
            {[5, 10, 20, 50].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setRechargeAmount(amt)}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                  rechargeAmount === amt
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                +{amt} TND
              </button>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsRechargeModalOpen(false)}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleRecharge}
              className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-md shadow-brand-500/20"
            >
              Confirmer le Paiement
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
