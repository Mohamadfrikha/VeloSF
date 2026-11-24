import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { ETAT_VELO } from '../../utils/constants';

export const VeloModal = ({ isOpen, onClose, onSave, velo, stations = [], types = [] }) => {
  const [formData, setFormData] = useState({
    modele: '',
    tarif_horaire: 1.5,
    etat: ETAT_VELO.DISPONIBLE,
    id_station: '',
    id_type: '',
    id_fournisseur: 1,
  });

  useEffect(() => {
    if (velo) {
      setFormData({
        modele: velo.modele || '',
        tarif_horaire: velo.tarif_horaire || 1.5,
        etat: velo.etat || ETAT_VELO.DISPONIBLE,
        id_station: velo.id_station || (stations[0]?.id_station || ''),
        id_type: velo.id_type || (types[0]?.id_type || ''),
        id_fournisseur: velo.id_fournisseur || 1,
      });
    } else {
      setFormData({
        modele: '',
        tarif_horaire: 1.5,
        etat: ETAT_VELO.DISPONIBLE,
        id_station: stations[0]?.id_station || '',
        id_type: types[0]?.id_type || '',
        id_fournisseur: 1,
      });
    }
  }, [velo, stations, types, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      tarif_horaire: parseFloat(formData.tarif_horaire),
      id_station: formData.id_station ? parseInt(formData.id_station) : null,
      id_type: formData.id_type ? parseInt(formData.id_type) : null,
      id_fournisseur: formData.id_fournisseur ? parseInt(formData.id_fournisseur) : 1,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={velo ? 'Modifier le Vélo' : 'Ajouter un Nouveau Vélo'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Modèle du Vélo
          </label>
          <input
            type="text"
            required
            placeholder="ex: Btwin Elops 520, E-VTT Sport Sfax"
            value={formData.modele}
            onChange={(e) => setFormData({ ...formData, modele: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Tarif Horaire (TND)
            </label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              required
              value={formData.tarif_horaire}
              onChange={(e) => setFormData({ ...formData, tarif_horaire: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              État Initial
            </label>
            <select
              value={formData.etat}
              onChange={(e) => setFormData({ ...formData, etat: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none bg-white"
            >
              <option value={ETAT_VELO.DISPONIBLE}>DISPONIBLE</option>
              <option value={ETAT_VELO.LOUE}>LOUÉ</option>
              <option value={ETAT_VELO.EN_PANNE}>EN PANNE</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Station de Rattachement
            </label>
            <select
              value={formData.id_station}
              onChange={(e) => setFormData({ ...formData, id_station: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none bg-white"
            >
              <option value="">Sélectionner une station</option>
              {stations.map((st) => (
                <option key={st.id_station} value={st.id_station}>
                  {st.nom} ({st.capacite} places)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Type de Vélo
            </label>
            <select
              value={formData.id_type}
              onChange={(e) => setFormData({ ...formData, id_type: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none bg-white"
            >
              <option value="">Sélectionner un type</option>
              {types.map((tp) => (
                <option key={tp.id_type} value={tp.id_type}>
                  {tp.nom || tp.categorie || `Type #${tp.id_type}`}
                </option>
              ))}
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
            {velo ? 'Enregistrer les modifications' : 'Créer le vélo'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
