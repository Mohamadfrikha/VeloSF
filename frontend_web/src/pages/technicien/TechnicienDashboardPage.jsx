import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ReparationModal } from '../../components/reparations/ReparationModal';
import { reparationService } from '../../services/reparationService';
import { missionService } from '../../services/missionService';
import { veloService } from '../../services/veloService';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Wrench, Truck, AlertTriangle, CheckCircle, Plus, RefreshCw, Bike } from 'lucide-react';

export const TechnicienDashboardPage = () => {
  const { user } = useAuth();
  const [reparations, setReparations] = useState([]);
  const [missions, setMissions] = useState([]);
  const [velos, setVelos] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRep, setEditingRep] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [reps, ms, vls] = await Promise.all([
        reparationService.getAll(),
        missionService.getAll(),
        veloService.getAll(),
      ]);
      setReparations(reps || []);
      setMissions(ms || []);
      setVelos(vls || []);
    } catch (err) {
      console.error('Error fetching technicien data', err);
    } finally {
      setLoading(false);
    }
  };

  const pannesEnAttente = reparations.filter((r) => r.etat === 'EN_ATTENTE');
  const reparationsEnCours = reparations.filter((r) => r.etat === 'EN_COURS');
  const missionsEnCours = missions.filter((m) => m.etat === 'EN_COURS' || m.etat === 'PLANIFIEE');

  const handleUpdateStatus = async (rep, nextEtat) => {
    try {
      await reparationService.update(rep.id_reparation, {
        ...rep,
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
        title="Espace Technicien & Atelier"
        subtitle={`Connecté en tant que ${user?.prenom || 'Mohamed'} ${user?.nom || 'Trabelsi'} (Technicien Réseau)`}
      />

      <div className="p-8 max-w-7xl mx-auto w-full space-y-8">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <StatCard
            title="Pannes en Attente"
            value={pannesEnAttente.length}
            subtitle="Priorité atelier Sfax"
            icon={AlertTriangle}
            color="amber"
          />
          <StatCard
            title="Réparations en Cours"
            value={reparationsEnCours.length}
            subtitle="En cours d'intervention"
            icon={Wrench}
            color="blue"
          />
          <StatCard
            title="Missions Régulation"
            value={missionsEnCours.length}
            subtitle="Tournées camion planifiées"
            icon={Truck}
            color="emerald"
          />
        </div>

        {/* Section 1: Urgent Repairs / Interventions */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-slate-800">
                Ordres de Réparation Prioritaires
              </h3>
              <p className="text-xs text-slate-400">
                Diagnostic et réparation des vélos signalés défectueux
              </p>
            </div>
            <button
              onClick={() => {
                setEditingRep(null);
                setIsModalOpen(true);
              }}
              className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-500/20 transition-all flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Nouveau Ticket Atelier</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold tracking-wider border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4">ID Ticket</th>
                  <th className="px-6 py-4">Vélo</th>
                  <th className="px-6 py-4">Panne Constatée</th>
                  <th className="px-6 py-4">Coût Diagnostic</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right">Action Immédiate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {reparations.map((rep) => {
                  const velo = velos.find((v) => v.id_velo === rep.id_velo);
                  return (
                    <tr key={rep.id_reparation} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-900">
                        #{rep.id_reparation}
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-800">
                        {velo?.modele || `Vélo #${rep.id_velo}`}
                      </td>
                      <td className="px-6 py-4 text-slate-600 max-w-xs truncate">
                        {rep.description_panne}
                      </td>
                      <td className="px-6 py-4 font-black text-slate-900">
                        {formatCurrency(rep.cout || 0)}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={rep.etat} />
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        {rep.etat === 'EN_ATTENTE' && (
                          <button
                            onClick={() => handleUpdateStatus(rep, 'EN_COURS')}
                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold transition-colors"
                          >
                            Prendre en charge
                          </button>
                        )}
                        {rep.etat === 'EN_COURS' && (
                          <button
                            onClick={() => handleUpdateStatus(rep, 'TERMINEE')}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold transition-colors"
                          >
                            Marquer Réparé
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 2: Regulation Missions */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-slate-800">
                Missions de Rééquilibrage par Camion
              </h3>
              <p className="text-xs text-slate-400">
                Transfert de vélos entre les stations de Sfax
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {missions.map((m) => (
              <div
                key={m.id_mission}
                className="p-5 rounded-2xl border border-slate-100 bg-slate-50/60 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-black text-slate-900">
                      Mission #{m.id_mission}
                    </span>
                    <StatusBadge status={m.etat} />
                  </div>
                  <h4 className="text-sm font-bold text-slate-800">{m.titre}</h4>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{m.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">Camion #{m.id_camion || '1'}</span>
                  {m.etat === 'PLANIFIEE' && (
                    <button
                      onClick={() =>
                        missionService
                          .update(m.id_mission, { ...m, etat: 'EN_COURS' })
                          .then(fetchData)
                      }
                      className="px-3 py-1 bg-brand-500 hover:bg-brand-600 text-white rounded-lg text-xs font-bold"
                    >
                      Démarrer
                    </button>
                  )}
                  {m.etat === 'EN_COURS' && (
                    <button
                      onClick={() =>
                        missionService
                          .update(m.id_mission, { ...m, etat: 'TERMINEE' })
                          .then(fetchData)
                      }
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
                    >
                      Clôturer
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ReparationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={(data) => {
          reparationService.create(data).then(() => {
            setIsModalOpen(false);
            fetchData();
          });
        }}
        velos={velos}
      />
    </div>
  );
};
