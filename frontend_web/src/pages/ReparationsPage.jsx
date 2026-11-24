import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/common/Navbar';
import { StatusBadge } from '../components/common/StatusBadge';
import { ReparationModal } from '../components/reparations/ReparationModal';
import { reparationService } from '../services/reparationService';
import { veloService } from '../services/veloService';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatCurrency } from '../utils/formatters';
import { Wrench, Plus, CheckCircle, RefreshCw, AlertCircle } from 'lucide-react';

export const ReparationsPage = () => {
  const { isResponsable, isTechnicien } = useAuth();
  const [reparations, setReparations] = useState([]);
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
      const [reps, vls] = await Promise.all([
        reparationService.getAll(),
        veloService.getAll(),
      ]);
      setReparations(reps || []);
      setVelos(vls || []);
    } catch (err) {
      console.error('Error fetching reparations', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveReparation = async (formData) => {
    try {
      if (editingRep) {
        await reparationService.update(editingRep.id_reparation, formData);
      } else {
        await reparationService.create(formData);
      }
      setIsModalOpen(false);
      setEditingRep(null);
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Échec de sauvegarde'}`);
    }
  };

  const handleSetStatus = async (rep, nextEtat) => {
    try {
      await reparationService.update(rep.id_reparation, {
        ...rep,
        etat: nextEtat,
      });
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Impossible de mettre à jour le statut'}`);
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        title="Gestion de Maintenance & Réparations"
        subtitle="Suivi des vélos endommagés, diagnostics et interventions de l'atelier Sfax"
      />

      <div className="p-8 max-w-7xl mx-auto w-full space-y-6">
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">
              Total Interventions: <strong className="text-brand-600">{reparations.length}</strong>
            </span>
          </div>

          {(isResponsable || isTechnicien) && (
            <button
              onClick={() => {
                setEditingRep(null);
                setIsModalOpen(true);
              }}
              className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-500/20 transition-all flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Nouveau Ticket Réparation</span>
            </button>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="text-center py-20">
              <RefreshCw className="w-8 h-8 text-brand-500 animate-spin mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-500">Chargement des ordres de réparation...</p>
            </div>
          ) : reparations.length === 0 ? (
            <div className="p-12 text-center">
              <Wrench className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h4 className="text-base font-bold text-slate-800">Aucune réparation en cours</h4>
              <p className="text-xs text-slate-400 mt-1">Tous les vélos de la flotte sont en parfait état.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase font-bold tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Vélo</th>
                    <th className="px-6 py-4">Panne Signalée</th>
                    <th className="px-6 py-4">Coût</th>
                    <th className="px-6 py-4">Statut</th>
                    <th className="px-6 py-4 text-right">Actions Rapides</th>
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
                        <td className="px-6 py-4">
                          <span className="font-bold text-slate-800">
                            {velo?.modele || `Vélo #${rep.id_velo}`}
                          </span>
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
                              onClick={() => handleSetStatus(rep, 'EN_COURS')}
                              className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold transition-colors"
                            >
                              Démarrer
                            </button>
                          )}
                          {rep.etat === 'EN_COURS' && (
                            <button
                              onClick={() => handleSetStatus(rep, 'TERMINEE')}
                              className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold transition-colors"
                            >
                              Marquer Terminée
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setEditingRep(rep);
                              setIsModalOpen(true);
                            }}
                            className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-100 rounded-lg text-xs font-semibold"
                          >
                            Éditer
                          </button>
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

      <ReparationModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingRep(null);
        }}
        onSave={handleSaveReparation}
        reparation={editingRep}
        velos={velos}
      />
    </div>
  );
};
