import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';

export const StationModal = ({ isOpen, onClose, onSave, station }) => {
  const [formData, setFormData] = useState({
    nom: '',
    capacite: 15,
    lieu: '',
    etat: 'ACTIVE',
  });

  useEffect(() => {
    if (station) {
      setFormData({
        nom: station.nom || '',
        capacite: station.capacite || 15,
        lieu: station.lieu || '',
        etat: station.etat || 'ACTIVE',
      });
    } else {
      setFormData({
        nom: '',
        capacite: 15,
        lieu: '',
        etat: 'ACTIVE',
      });
    }
  }, [station, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      capacite: parseInt(formData.capacite),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={station ? 'Modifier la Station' : 'Ajouter une Nouvelle Station'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Nom de la Station
          </label>
          <input
            type="text"
            required
            placeholder="ex: Station Bab Diwan, Station Sfax El Jadida"
            value={formData.nom}
            onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Lieu / Adresse dans Sfax
          </label>
          <input
            type="text"
            required
            placeholder="ex: Avenue Habib Bourguiba, Sfax"
            value={formData.lieu}
            onChange={(e) => setFormData({ ...formData, lieu: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Capacité (Bornes)
            </label>
            <input
              type="number"
              min="1"
              required
              value={formData.capacite}
              onChange={(e) => setFormData({ ...formData, capacite: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              État
            </label>
            <select
              value={formData.etat}
              onChange={(e) => setFormData({ ...formData, etat: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none bg-white"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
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
            {station ? 'Enregistrer' : 'Créer la station'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
