import React from 'react';
import { MapPin, Bike, Edit, Trash2, ArrowRight } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { useAuth } from '../../context/AuthContext';

export const StationCard = ({ station, velosCount = 0, onSelect, onEdit, onDelete }) => {
  const { isResponsable } = useAuth();
  const capacite = station.capacite || 10;
  const occupancyPercent = Math.min(100, Math.round((velosCount / capacite) * 100));

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition-all p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600 font-black">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-black text-slate-800 leading-tight">
                {station.nom}
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">{station.lieu || 'Sfax Centre'}</p>
            </div>
          </div>
          <StatusBadge status={station.etat || 'ACTIVE'} />
        </div>

        {/* Capacity bar */}
        <div className="mt-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Bike className="w-3.5 h-3.5 text-brand-500" /> Vélos disponibles
            </span>
            <span className="text-slate-800 font-bold">
              {velosCount} / {capacite} places
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                occupancyPercent > 80
                  ? 'bg-amber-500'
                  : occupancyPercent === 0
                  ? 'bg-rose-500'
                  : 'bg-brand-500'
              }`}
              style={{ width: `${occupancyPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
        <button
          onClick={() => onSelect && onSelect(station)}
          className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1 transition-colors"
        >
          <span>Voir les vélos</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        {isResponsable && (
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                onClick={() => onEdit(station)}
                className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-slate-50 rounded-lg transition-colors"
              >
                <Edit className="w-4 h-4" />
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(station.id_station)}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
