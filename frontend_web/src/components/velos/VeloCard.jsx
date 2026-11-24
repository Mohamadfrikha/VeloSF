import React from 'react';
import { StatusBadge } from '../common/StatusBadge';
import { getBikeImage } from '../../utils/constants';
import { formatCurrency } from '../../utils/formatters';
import { MapPin, BatteryCharging, Wrench, Edit, Trash2, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const VeloCard = ({ velo, onRent, onRepair, onEdit, onDelete, stationName }) => {
  const { isResponsable, isTechnicien, isAbonne, isOccasionnel } = useAuth();
  const bikeImage = getBikeImage(velo);
  const isAvailable = velo.etat === 'DISPONIBLE';
  const isBroken = velo.etat === 'EN_PANNE';

  return (
    <div className="group bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-brand-200 transition-all duration-300 flex flex-col overflow-hidden">
      {/* Bike Image Banner */}
      <div className="relative h-48 bg-gradient-to-b from-slate-50 to-slate-100/60 flex items-center justify-center p-4 overflow-hidden">
        {/* Status Badge */}
        <div className="absolute top-3 left-3 z-10">
          <StatusBadge status={velo.etat} />
        </div>

        {/* Action icons for Responsable */}
        {isResponsable && (
          <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 backdrop-blur-sm p-1 rounded-xl shadow-sm z-10">
            {onEdit && (
              <button
                onClick={() => onEdit(velo)}
                className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-slate-100 rounded-lg transition-colors"
                title="Modifier"
              >
                <Edit className="w-4 h-4" />
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(velo.id_velo)}
                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                title="Supprimer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Real Bike Image */}
        <img
          src={bikeImage}
          alt={velo.modele || 'VéloSF'}
          className="max-h-36 w-auto object-contain transform group-hover:scale-105 transition-transform duration-300 drop-shadow-md"
        />
      </div>

      {/* Bike Details */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-2 py-0.5 rounded-md">
                {velo.type_nom || 'Vélo Urbain'}
              </span>
              <h4 className="text-base font-black text-slate-800 mt-1.5 group-hover:text-brand-600 transition-colors">
                {velo.modele || `Vélo #${velo.id_velo}`}
              </h4>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block font-medium">Tarif</span>
              <span className="text-sm font-black text-slate-900">
                {formatCurrency(velo.tarif_horaire || 1.5)}/h
              </span>
            </div>
          </div>

          {/* Station location */}
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <MapPin className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
            <span className="truncate font-medium">
              Station: <strong className="text-slate-700">{stationName || `Station #${velo.id_station || 'Sfax'}`}</strong>
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          {isAvailable && (isAbonne || isOccasionnel || isResponsable) && (
            <button
              onClick={() => onRent && onRent(velo)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-500/20 transition-all hover:shadow-lg"
            >
              <span>Louer ce vélo</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          )}

          {isBroken && (isTechnicien || isResponsable) && (
            <button
              onClick={() => onRepair && onRepair(velo)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-md shadow-amber-500/20 transition-all"
            >
              <Wrench className="w-4 h-4" />
              <span>Diagnostiquer & Réparer</span>
            </button>
          )}

          {!isAvailable && !isBroken && (
            <div className="text-center py-2 text-xs font-semibold text-slate-400 bg-slate-50 rounded-xl">
              Vélo actuellement en cours de location
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
