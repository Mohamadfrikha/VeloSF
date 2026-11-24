import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { ETAT_REPARATION } from '../../utils/constants';

export const ReparationModal = ({ isOpen, onClose, onSave, reparation, velos = [] }) => {
  const [formData, setFormData] = useState({
    id_velo: '',
    description_panne: '',
    cout: 0,
    etat: ETAT_REPARATION.EN_ATTENTE,
    id_technicien: 1,
  });

  useEffect(() => {
    if (reparation) {
      setFormData({
        id_velo: reparation.id_velo || (velos[0]?.id_velo || ''),
        description_panne: reparation.description_panne || '',
        cout: reparation.cout || 0,
        etat: reparation.etat || ETAT_REPARATION.EN_ATTENTE,
        id_technicien: reparation.id_technicien || 1,
      });
    } else {
      setFormData({
        id_velo: velos[0]?.id_velo || '',
        description_panne: '',
        cout: 0,
        etat: ETAT_REPARATION.EN_ATTENTE,
        id_technicien: 1,
      });
    }
  }, [reparation, velos, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      id_velo: parseInt(formData.id_velo),
      cout: parseFloat(formData.cout),
      id_technicien: parseInt(formData.id_technicien),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={reparation ? 'Modifier la Réparation' : 'Créer un Ordre de Réparation'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Vélo Concerné
          </label>
          <select
            value={formData.id_velo}
            onChange={(e) => setFormData({ ...formData, id_velo: e.target.value })}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none bg-white"
          >
            <option value="">Sélectionner un vélo</option>
            {velos.map((v) => (
              <option key={v.id_velo} value={v.id_velo}>
                #{v.id_velo} - {v.modele || 'Vélo'} ({v.etat})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Description de la Panne
          </label>
          <textarea
            rows="3"
            required
            placeholder="ex: Chaîne cassée, frein avant défectueux, crevaison pneu arrière..."
            value={formData.description_panne}
            onChange={(e) => setFormData({ ...formData, description_panne: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Coût Estimé (TND)
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={formData.cout}
              onChange={(e) => setFormData({ ...formData, cout: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Statut Réparation
            </label>
            <select
              value={formData.etat}
              onChange={(e) => setFormData({ ...formData, etat: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none bg-white"
            >
              <option value={ETAT_REPARATION.EN_ATTENTE}>EN ATTENTE</option>
              <option value={ETAT_REPARATION.EN_COURS}>EN COURS</option>
              <option value={ETAT_REPARATION.TERMINEE}>TERMINÉE</option>
            </select>
          </div>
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
            {reparation ? 'Enregistrer' : 'Valider le ticket'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
