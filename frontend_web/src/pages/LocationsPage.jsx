import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/common/Navbar';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { locationService } from '../services/locationService';
import { stationService } from '../services/stationService';
import { veloService } from '../services/veloService';
import { formatDate, formatCurrency } from '../utils/formatters';
import { Clock, CheckCircle2, RotateCcw, RefreshCw } from 'lucide-react';

export const LocationsPage = () => {
  const [locations, setLocations] = useState([]);
  const [stations, setStations] = useState([]);
  const [velos, setVelos] = useState([]);
  const [loading, setLoading] = useState(true);

  // Return modal
  const [returningLoc, setReturningLoc] = useState(null);
  const [selectedReturnStation, setSelectedReturnStation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [locs, sts, vls] = await Promise.all([
        locationService.getAll(),
        stationService.getAll(),
        veloService.getAll(),
      ]);
      setLocations(locs || []);
      setStations(sts || []);
      setVelos(vls || []);
    } catch (err) {
      console.error('Error fetching locations', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReturnBike = async () => {
    if (!returningLoc || !selectedReturnStation) {
      alert('Veuillez sélectionner une station de restitution');
      return;
    }
    try {
      setIsSubmitting(true);
      await locationService.restituer({
        id_location: returningLoc.id_location,
        id_station_retour: parseInt(selectedReturnStation),
      });
      alert('Vélo restitué avec succès à la station !');
      setReturningLoc(null);
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Échec de la restitution'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        title="Historique des Locations"
        subtitle="Suivi des trajets, temps d'utilisation et restitutions de vélos"
      />

      <div className="p-8 max-w-7xl mx-auto w-full space-y-6">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="text-center py-20">
              <RefreshCw className="w-8 h-8 text-brand-500 animate-spin mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-500">Chargement des locations...</p>
            </div>
          ) : locations.length === 0 ? (
            <div className="p-12 text-center">
              <Clock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h4 className="text-base font-bold text-slate-800">Aucune location enregistrée</h4>
              <p className="text-xs text-slate-400 mt-1">Les locations effectuées apparaîtront ici.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase font-bold tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4">ID Location</th>
                    <th className="px-6 py-4">Vélo</th>
                    <th className="px-6 py-4">Date Début</th>
                    <th className="px-6 py-4">Date Fin</th>
                    <th className="px-6 py-4">Montant Total</th>
                    <th className="px-6 py-4">Statut</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {locations.map((loc) => {
                    const isActive = !loc.date_fin;
                    const velo = velos.find((v) => v.id_velo === loc.id_velo);
                    return (
                      <tr key={loc.id_location} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-900">
                          #{loc.id_location}
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-brand-600">
                            {velo?.modele || `Vélo #${loc.id_velo}`}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {formatDate(loc.date_debut)}
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {loc.date_fin ? formatDate(loc.date_fin) : '-'}
                        </td>
                        <td className="px-6 py-4 font-black text-slate-900">
                          {formatCurrency(loc.montant_total || 0)}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge
                            status={isActive ? 'EN_COURS' : 'TERMINEE'}
                            label={isActive ? 'EN COURS' : 'TERMINÉE'}
                          />
                        </td>
                        <td className="px-6 py-4 text-right">
                          {isActive && (
                            <button
                              onClick={() => {
                                setReturningLoc(loc);
                                setSelectedReturnStation(stations[0]?.id_station || '');
                              }}
                              className="px-3 py-1.5 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-bold text-xs transition-colors inline-flex items-center gap-1.5"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Restituer</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Return Modal */}
      <Modal
        isOpen={!!returningLoc}
        onClose={() => setReturningLoc(null)}
        title="Restitution du Vélo"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Sélectionnez la station d'arrivée à Sfax dans laquelle vous déposez le vélo #{returningLoc?.id_velo}.
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Station de Dépôt
            </label>
            <select
              value={selectedReturnStation}
              onChange={(e) => setSelectedReturnStation(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none bg-white"
            >
              {stations.map((st) => (
                <option key={st.id_station} value={st.id_station}>
                  {st.nom} ({st.lieu})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setReturningLoc(null)}
              className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleReturnBike}
              className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-md shadow-brand-500/20"
            >
              {isSubmitting ? 'Validation...' : 'Confirmer la restitution'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
