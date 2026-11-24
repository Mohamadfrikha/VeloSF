import React from 'react';

const statusStyles = {
  // Vélo states
  DISPONIBLE: 'bg-emerald-50 text-emerald-700 border-emerald-200 dot-emerald-500',
  LOUE: 'bg-blue-50 text-blue-700 border-blue-200 dot-blue-500',
  EN_PANNE: 'bg-rose-50 text-rose-700 border-rose-200 dot-rose-500',
  
  // Mission / Reparation states
  EN_ATTENTE: 'bg-amber-50 text-amber-700 border-amber-200 dot-amber-500',
  PLANIFIEE: 'bg-amber-50 text-amber-700 border-amber-200 dot-amber-500',
  EN_COURS: 'bg-indigo-50 text-indigo-700 border-indigo-200 dot-indigo-500',
  TERMINEE: 'bg-emerald-50 text-emerald-700 border-emerald-200 dot-emerald-500',
  ANNULEE: 'bg-slate-100 text-slate-600 border-slate-200 dot-slate-400',
  
  // Station states
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200 dot-emerald-500',
  INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200 dot-slate-400',
};

export const StatusBadge = ({ status, label }) => {
  const normalized = (status || '').toUpperCase();
  const style = statusStyles[normalized] || 'bg-slate-100 text-slate-700 border-slate-200 dot-slate-400';
  const dotColor = style.split(' ').find(c => c.startsWith('dot-'))?.replace('dot-', 'bg-') || 'bg-slate-400';

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      {label || status}
    </span>
  );
};
