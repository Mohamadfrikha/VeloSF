import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { ETAT_MISSION } from '../../utils/constants';

export const MissionModal = ({ isOpen, onClose, onSave, mission, camions = [], itineraires = [] }) => {
  const [formData, setFormData] = useState({
    titre: '',
    description: '',
    etat: ETAT_MISSION.PLANIFIEE,
    id_camion: '',
    id_itineraire: '',
    id_technicien: 1,
  });

  useEffect(() => {
    if (mission) {
      setFormData({
        titre: mission.titre || '',
        description: mission.description || '',
        etat: mission.etat || ETAT_MISSION.PLANIFIEE,
        id_camion: mission.id_camion || (camions[0]?.id_camion || ''),
        id_itineraire: mission.id_itineraire || (itineraires[0]?.id_itineraire || ''),
        id_technicien: mission.id_technicien || 1,
      });
    } else {
      setFormData({
        titre: '',
        description: '',
        etat: ETAT_MISSION.PLANIFIEE,
        id_camion: camions[0]?.id_camion || '',
        id_itineraire: itineraires[0]?.id_itineraire || '',
        id_technicien: 1,
      });
    }
  }, [mission, camions, itineraires, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      id_camion: formData.id_camion ? parseInt(formData.id_camion) : null,
      id_itineraire: formData.id_itineraire ? parseInt(formData.id_itineraire) : null,
      id_technicien: parseInt(formData.id_technicien),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mission ? 'Modifier la Mission' : 'Planifier une Mission de Régulation'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Titre de la Mission
          </label>
          <input
            type="text"
            required
            placeholder="ex: Rééquilibrage Bab Diwan vers Technopole"
            value={formData.titre}
            onChange={(e) => setFormData({ ...formData, titre: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Instructions / Détails
          </label>
          <textarea
            rows="3"
            placeholder="ex: Charger 6 vélos à Bab Diwan et les acheminer à la station Technopole..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Camion Affecté
            </label>
            <select
              value={formData.id_camion}
              onChange={(e) => setFormData({ ...formData, id_camion: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none bg-white"
            >
              <option value="">Sélectionner un camion</option>
              {camions.map((c) => (
                <option key={c.id_camion} value={c.id_camion}>
                  {c.immatriculation || `Camion #${c.id_camion}`} (cap: {c.capacite || 10})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Itinéraire
            </label>
            <select
              value={formData.id_itineraire}
              onChange={(e) => setFormData({ ...formData, id_itineraire: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none bg-white"
            >
              <option value="">Sélectionner l'itinéraire</option>
              {itineraires.map((it) => (
                <option key={it.id_itineraire} value={it.id_itineraire}>
                  {it.nom || `Itinéraire #${it.id_itineraire}`}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Statut
          </label>
          <select
            value={formData.etat}
            onChange={(e) => setFormData({ ...formData, etat: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none bg-white"
          >
            <option value={ETAT_MISSION.PLANIFIEE}>PLANIFIÉE</option>
            <option value={ETAT_MISSION.EN_COURS}>EN COURS</option>
            <option value={ETAT_MISSION.TERMINEE}>TERMINÉE</option>
            <option value={ETAT_MISSION.ANNULEE}>ANNULÉE</option>
          </select>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs transition-colors"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-md shadow-brand-500/20 transition-all"
          >
            {mission ? 'Enregistrer' : 'Créer la mission'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
