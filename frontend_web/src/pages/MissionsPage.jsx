import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/common/Navbar';
import { StatusBadge } from '../components/common/StatusBadge';
import { MissionModal } from '../components/missions/MissionModal';
import { missionService } from '../services/missionService';
import { useAuth } from '../context/AuthContext';
import { Truck, Plus, RefreshCw, Route, MapPin } from 'lucide-react';

export const MissionsPage = () => {
  const { isResponsable, isTechnicien } = useAuth();
  const [missions, setMissions] = useState([]);
  const [camions, setCamions] = useState([]);
  const [itineraires, setItineraires] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMission, setEditingMission] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ms, cms, its] = await Promise.all([
        missionService.getAll(),
        missionService.getCamions().catch(() => []),
        missionService.getItineraires().catch(() => []),
      ]);
      setMissions(ms || []);
      setCamions(cms || []);
      setItineraires(its || []);
    } catch (err) {
      console.error('Error fetching missions', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMission = async (formData) => {
    try {
      if (editingMission) {
        await missionService.update(editingMission.id_mission, formData);
      } else {
        await missionService.create(formData);
      }
      setIsModalOpen(false);
      setEditingMission(null);
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Échec de sauvegarde'}`);
    }
  };

  const handleSetStatus = async (mission, nextEtat) => {
    try {
      await missionService.update(mission.id_mission, {
        ...mission,
        etat: nextEtat,
      });
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Échec de mise à jour'}`);
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        title="Missions de Régulation & Rééquilibrage"
        subtitle="Organisation des tournées de camions pour optimiser la disponibilité des vélos à Sfax"
      />

      <div className="p-8 max-w-7xl mx-auto w-full space-y-6">
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">
              Missions Actives: <strong className="text-brand-600">{missions.length}</strong>
            </span>
          </div>

          {(isResponsable || isTechnicien) && (
            <button
              onClick={() => {
                setEditingMission(null);
                setIsModalOpen(true);
              }}
              className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-500/20 transition-all flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Planifier une Mission</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-full text-center py-20">
              <RefreshCw className="w-8 h-8 text-brand-500 animate-spin mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-500">Chargement des missions...</p>
            </div>
          ) : missions.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-slate-100 p-12 text-center">
              <Truck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h4 className="text-base font-bold text-slate-800">Aucune mission planifiée</h4>
              <p className="text-xs text-slate-400 mt-1">Créez une mission pour démarrer les transferts de vélos.</p>
            </div>
          ) : (
            missions.map((m) => {
              const camion = camions.find((c) => c.id_camion === m.id_camion);
              const itineraire = itineraires.find((i) => i.id_itineraire === m.id_itineraire);
              return (
                <div
                  key={m.id_mission}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="w-9 h-9 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600 font-bold">
                        <Truck className="w-4 h-4" />
                      </div>
                      <StatusBadge status={m.etat} />
                    </div>

                    <h4 className="text-base font-black text-slate-800">
                      {m.titre || `Mission #${m.id_mission}`}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {m.description || 'Transfert et rééquilibrage de flotte entre stations.'}
                    </p>

                    <div className="mt-4 space-y-2 pt-3 border-t border-slate-50 text-xs">
                      <div className="flex items-center gap-2 text-slate-600 font-medium">
                        <Truck className="w-3.5 h-3.5 text-slate-400" />
                        <span>Camion: <strong className="text-slate-800">{camion?.immatriculation || 'Non assigné'}</strong></span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600 font-medium">
                        <Route className="w-3.5 h-3.5 text-slate-400" />
                        <span>Itinéraire: <strong className="text-slate-800">{itineraire?.nom || 'Circuit Sfax'}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {m.etat === 'PLANIFIEE' && (
                        <button
                          onClick={() => handleSetStatus(m, 'EN_COURS')}
                          className="px-2.5 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-lg text-xs font-bold transition-colors"
                        >
                          Démarrer
                        </button>
                      )}
                      {m.etat === 'EN_COURS' && (
                        <button
                          onClick={() => handleSetStatus(m, 'TERMINEE')}
                          className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold transition-colors"
                        >
                          Terminer
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        setEditingMission(m);
                        setIsModalOpen(true);
                      }}
                      className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-50 rounded-lg text-xs font-semibold"
                    >
                      Détails
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <MissionModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingMission(null);
        }}
        onSave={handleSaveMission}
        mission={editingMission}
        camions={camions}
        itineraires={itineraires}
      />
    </div>
  );
};
