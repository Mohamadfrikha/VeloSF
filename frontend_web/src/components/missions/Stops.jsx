import React from 'react';
import { StatusPill } from '../ui/Display';
import { ETAPE_TYPES } from '../../utils/constants';

export const etapeAction = (etape) => {
  const verb = ETAPE_TYPES[etape.type_etape] || etape.type_etape;
  if (etape.type_etape === 'REPARATION') return etape.description || verb;
  const n = etape.nombre_velos || 0;
  return `${verb} ${n} vélo${n > 1 ? 's' : ''}`;
};

export const sortEtapes = (etapes = []) => [...etapes].sort((a, b) => a.ordre - b.ordre);

const PROGRESS = {
  done: { label: 'Fait', tone: 'green' },
  current: { label: 'En cours', tone: 'blue' },
  todo: { label: 'À faire', tone: 'grey' },
};

/** Liste numérotée des arrêts (maquettes « Itinéraires » et « Exécuter un ordre »). */
export const StopsList = ({ etapes, stationsById, codes = {}, progress, onSelect, selectedId }) => (
  <ol className="space-y-2.5">
    {etapes.map((e, i) => {
      const station = stationsById[e.station_id];
      const state = progress?.(e, i);
      const selected = selectedId === e.id;
      const Tag = onSelect ? 'button' : 'div';
      return (
        <li key={e.id}>
          <Tag
            type={onSelect ? 'button' : undefined}
            onClick={onSelect ? () => onSelect(e) : undefined}
            className={`flex w-full items-center gap-3 rounded-xl border bg-page px-3.5 py-3 text-left ${
              selected || state === 'current' ? 'border-info bg-white' : 'border-line'
            }`}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
              {i + 1}
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
              {codes[e.station_id] ? `${codes[e.station_id]} · ` : ''}
              {station?.nom || 'Station'}
            </span>
            <span className="hidden shrink-0 text-[13px] text-ink-muted sm:inline">{etapeAction(e)}</span>
            {state && <StatusPill tone={PROGRESS[state].tone}>{PROGRESS[state].label}</StatusPill>}
          </Tag>
        </li>
      );
    })}
  </ol>
);
