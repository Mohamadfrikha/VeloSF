import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/common/Navbar';
import { StationCard } from '../components/stations/StationCard';
import { StationModal } from '../components/stations/StationModal';
import { stationService } from '../services/stationService';
import { veloService } from '../services/veloService';
import { useAuth } from '../context/AuthContext';
import { MapPin, Plus, Search, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const StationsPage = () => {
  const { isResponsable } = useAuth();
  const navigate = useNavigate();
  const [stations, setStations] = useState([]);
  const [velos, setVelos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [isStationModalOpen, setIsStationModalOpen] = useState(false);
  const [editingStation, setEditingStation] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [stData, vData] = await Promise.all([
        stationService.getAll(),
        veloService.getAll(),
      ]);
      setStations(stData || []);
      setVelos(vData || []);
    } catch (err) {
      console.error('Error fetching stations', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStation = async (formData) => {
    try {
      if (editingStation) {
        await stationService.update(editingStation.id_station, formData);
      } else {
        await stationService.create(formData);
      }
      setIsStationModalOpen(false);
      setEditingStation(null);
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Échec de sauvegarde'}`);
    }
  };

  const handleDeleteStation = async (id) => {
    if (!window.confirm(`Supprimer la station #${id} ?`)) return;
    try {
      await stationService.delete(id);
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Échec de suppression'}`);
    }
  };

  const filteredStations = stations.filter(
    (s) =>
      (s.nom || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.lieu || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex-1 min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        title="Réseau des Stations"
        subtitle="Emplacements des bornes de retrait et restitution à Sfax"
      />

      <div className="p-8 max-w-7xl mx-auto w-full space-y-6">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher une station (Bab Diwan, Technopole, ...)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs font-medium rounded-xl border border-slate-200 focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          {isResponsable && (
            <button
              onClick={() => {
                setEditingStation(null);
                setIsStationModalOpen(true);
              }}
              className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-500/20 transition-all flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvelle Station</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="text-center py-20">
            <RefreshCw className="w-8 h-8 text-brand-500 animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-500">Chargement des stations...</p>
          </div>
        ) : filteredStations.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
            <MapPin className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h4 className="text-base font-bold text-slate-800">Aucune station trouvée</h4>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStations.map((station) => (
              <StationCard
                key={station.id_station}
                station={station}
                velosCount={velos.filter((v) => v.id_station === station.id_station).length}
                onSelect={(st) => navigate(`/velos`)}
                onEdit={(st) => {
                  setEditingStation(st);
                  setIsStationModalOpen(true);
                }}
                onDelete={handleDeleteStation}
              />
            ))}
          </div>
        )}
      </div>

      <StationModal
        isOpen={isStationModalOpen}
        onClose={() => {
          setIsStationModalOpen(false);
          setEditingStation(null);
        }}
        onSave={handleSaveStation}
        station={editingStation}
      />
    </div>
  );
};
