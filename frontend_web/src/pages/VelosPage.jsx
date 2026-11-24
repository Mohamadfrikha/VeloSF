import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/common/Navbar';
import { VeloCard } from '../components/velos/VeloCard';
import { VeloModal } from '../components/velos/VeloModal';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { veloService } from '../services/veloService';
import { stationService } from '../services/stationService';
import { locationService } from '../services/locationService';
import { reparationService } from '../services/reparationService';
import { useAuth } from '../context/AuthContext';
import { getBikeImage, ETAT_VELO } from '../utils/constants';
import { formatCurrency } from '../utils/formatters';
import {
  Bike,
  Plus,
  Search,
  Filter,
  Grid,
  List,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

export const VelosPage = () => {
  const { isResponsable, isTechnicien, isAbonne, isOccasionnel } = useAuth();
  const [velos, setVelos] = useState([]);
  const [stations, setStations] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStation, setSelectedStation] = useState('');
  const [selectedEtat, setSelectedEtat] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  // Modals
  const [isVeloModalOpen, setIsVeloModalOpen] = useState(false);
  const [editingVelo, setEditingVelo] = useState(null);

  // Rent Modal
  const [rentingVelo, setRentingVelo] = useState(null);
  const [rentDuration, setRentDuration] = useState(1);
  const [rentSuccess, setRentSuccess] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [velosData, stationsData, typesData] = await Promise.all([
        veloService.getAll(),
        stationService.getAll(),
        veloService.getTypes().catch(() => []),
      ]);
      setVelos(velosData || []);
      setStations(stationsData || []);
      setTypes(typesData || []);
    } catch (err) {
      console.error('Error fetching velos data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveVelo = async (formData) => {
    try {
      if (editingVelo) {
        await veloService.update(editingVelo.id_velo, formData);
      } else {
        await veloService.create(formData);
      }
      setIsVeloModalOpen(false);
      setEditingVelo(null);
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Échec de sauvegarde'}`);
    }
  };

  const handleDeleteVelo = async (id) => {
    if (!window.confirm(`Confirmez-vous la suppression du vélo #${id} ?`)) return;
    try {
      await veloService.delete(id);
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Échec de suppression'}`);
    }
  };

  const handleRentVelo = async () => {
    if (!rentingVelo) return;
    try {
      const payload = {
        id_utilisateur: 1,
        id_velo: rentingVelo.id_velo,
        duree_prevue_heures: rentDuration,
      };
      await locationService.louer(payload);
      setRentSuccess(`Le vélo #${rentingVelo.id_velo} a été déverrouillé avec succès !`);
      setTimeout(() => {
        setRentSuccess(null);
        setRentingVelo(null);
        fetchData();
      }, 2000);
    } catch (err) {
      alert(`Erreur de location: ${err.userMessage || 'Impossible de louer ce vélo'}`);
    }
  };

  const filteredVelos = velos.filter((v) => {
    const matchSearch =
      (v.modele || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(v.id_velo).includes(searchTerm);
    const matchStation = selectedStation ? String(v.id_station) === String(selectedStation) : true;
    const matchEtat = selectedEtat ? v.etat === selectedEtat : true;
    return matchSearch && matchStation && matchEtat;
  });

  return (
    <div className="flex-1 min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        title="Parc de Vélos VéloSF"
        subtitle="Visualisation détaillée avec photos, spécifications et disponibilité en temps réel"
      />

      <div className="p-8 max-w-7xl mx-auto w-full space-y-6">
        {/* Top Control Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher par modèle ou identifiant..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs font-medium rounded-xl border border-slate-200 focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedEtat}
              onChange={(e) => setSelectedEtat(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Tous les états</option>
              <option value={ETAT_VELO.DISPONIBLE}>DISPONIBLE</option>
              <option value={ETAT_VELO.LOUE}>LOUÉ</option>
              <option value={ETAT_VELO.EN_PANNE}>EN PANNE</option>
            </select>

            <select
              value={selectedStation}
              onChange={(e) => setSelectedStation(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Toutes les stations</option>
              {stations.map((st) => (
                <option key={st.id_station} value={st.id_station}>
                  {st.nom}
                </option>
              ))}
            </select>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'grid' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-400'
                }`}
                title="Vue Cartes avec Photos"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'table' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-400'
                }`}
                title="Vue Tableau Synthétique"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {/* Add Bike button (Responsable) */}
            {isResponsable && (
              <button
                onClick={() => {
                  setEditingVelo(null);
                  setIsVeloModalOpen(true);
                }}
                className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-500/20 transition-all flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter un Vélo</span>
              </button>
            )}
          </div>
        </div>

        {/* Content Section */}
        {loading ? (
          <div className="text-center py-20">
            <RefreshCw className="w-8 h-8 text-brand-500 animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-500">Chargement de la flotte...</p>
          </div>
        ) : filteredVelos.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
            <Bike className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h4 className="text-base font-bold text-slate-800">Aucun vélo ne correspond à vos filtres</h4>
            <p className="text-xs text-slate-400 mt-1">Modifiez vos critères de recherche ou réinitialisez les filtres.</p>
          </div>
        ) : viewMode === 'grid' ? (
          /* Card View with High-Resolution Photos */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredVelos.map((velo) => (
              <VeloCard
                key={velo.id_velo}
                velo={velo}
                stationName={stations.find((s) => s.id_station === velo.id_station)?.nom}
                onRent={(v) => setRentingVelo(v)}
                onEdit={(v) => {
                  setEditingVelo(v);
                  setIsVeloModalOpen(true);
                }}
                onDelete={handleDeleteVelo}
              />
            ))}
          </div>
        ) : (
          /* Table View */
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase font-bold tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4">Vélo & Photo</th>
                    <th className="px-6 py-4">Modèle</th>
                    <th className="px-6 py-4">Station</th>
                    <th className="px-6 py-4">Tarif</th>
                    <th className="px-6 py-4">Statut</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredVelos.map((velo) => (
                    <tr key={velo.id_velo} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={getBikeImage(velo)}
                            alt=""
                            className="w-12 h-9 object-contain bg-slate-50 p-1 rounded-lg border border-slate-100"
                          />
                          <span className="font-bold text-slate-900">#{velo.id_velo}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 font-bold text-slate-800">
                        {velo.modele || 'Modèle Urbain Sfax'}
                      </td>
                      <td className="px-6 py-3.5 text-slate-500">
                        {stations.find((s) => s.id_station === velo.id_station)?.nom || '-'}
                      </td>
                      <td className="px-6 py-3.5 font-bold text-slate-900">
                        {formatCurrency(velo.tarif_horaire || 1.5)}/h
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge status={velo.etat} />
                      </td>
                      <td className="px-6 py-3.5 text-right space-x-2">
                        {velo.etat === 'DISPONIBLE' && (
                          <button
                            onClick={() => setRentingVelo(velo)}
                            className="px-3 py-1.5 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-bold text-xs transition-colors"
                          >
                            Louer
                          </button>
                        )}
                        {isResponsable && (
                          <>
                            <button
                              onClick={() => {
                                setEditingVelo(velo);
                                setIsVeloModalOpen(true);
                              }}
                              className="px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-semibold"
                            >
                              Modifier
                            </button>
                            <button
                              onClick={() => handleDeleteVelo(velo.id_velo)}
                              className="px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold"
                            >
                              Supprimer
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Velo Modal */}
      <VeloModal
        isOpen={isVeloModalOpen}
        onClose={() => {
          setIsVeloModalOpen(false);
          setEditingVelo(null);
        }}
        onSave={handleSaveVelo}
        velo={editingVelo}
        stations={stations}
        types={types}
      />

      {/* Rental Confirmation Modal */}
      <Modal
        isOpen={!!rentingVelo}
        onClose={() => setRentingVelo(null)}
        title="Confirmation de Location"
      >
        {rentSuccess ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
            <h4 className="text-base font-bold text-slate-800">{rentSuccess}</h4>
            <p className="text-xs text-slate-500">Bonne route sur les pistes cyclables de Sfax !</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <img
                src={getBikeImage(rentingVelo)}
                alt=""
                className="w-24 h-16 object-contain"
              />
              <div>
                <h4 className="font-bold text-slate-800 text-sm">
                  {rentingVelo?.modele || `Vélo #${rentingVelo?.id_velo}`}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tarif: <strong className="text-slate-700">{formatCurrency(rentingVelo?.tarif_horaire || 1.5)}/h</strong>
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Durée Estimée (heures)
              </label>
              <input
                type="number"
                min="1"
                max="12"
                value={rentDuration}
                onChange={(e) => setRentDuration(parseInt(e.target.value) || 1)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div className="p-3 bg-emerald-50 rounded-xl text-xs text-emerald-800 font-medium">
              Débit estimé sur votre compte : {formatCurrency((rentingVelo?.tarif_horaire || 1.5) * rentDuration)}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRentingVelo(null)}
                className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleRentVelo}
                className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-md shadow-brand-500/20"
              >
                Déverrouiller & Louer
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
