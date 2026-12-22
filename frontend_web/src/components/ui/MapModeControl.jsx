import React, { useState } from 'react';
import L from 'leaflet';
import { Map as MapIcon, Satellite } from 'lucide-react';

const STORAGE_KEY = 'velosf_map_mode';

export const MAP_MODES = {
  plan: {
    label: 'Plan',
    layers: [
      {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        options: { attribution: '&copy; OpenStreetMap', maxZoom: 19 },
      },
    ],
  },
  satellite: {
    label: 'Satellite',
    layers: [
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        options: { attribution: '&copy; Esri', maxZoom: 19 },
      },
      {
        url: 'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        options: { maxZoom: 19, opacity: 0.85 },
      },
    ],
  },
};

export const useMapMode = () => {
  const [mode, setModeState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'satellite' ? 'satellite' : 'plan';
    } catch {
      return 'plan';
    }
  });

  const setMode = (next) => {
    setModeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* stockage indisponible */
    }
  };

  return [mode, setMode];
};

export const applyMapTileLayer = (map, layerListRef, mode) => {
  if (!map) return;
  (layerListRef.current || []).forEach((layer) => map.removeLayer(layer));
  const cfg = MAP_MODES[mode] || MAP_MODES.plan;
  layerListRef.current = cfg.layers.map(({ url, options }) => L.tileLayer(url, options).addTo(map));
};

export const MapModeToggle = ({ mode, onChange }) => (
  <div
    className="no-print absolute bottom-2.5 left-2.5 z-[1000] inline-flex rounded-lg border border-line bg-white/95 p-0.5 shadow-sm backdrop-blur-sm"
    onClick={(e) => e.stopPropagation()}
    role="group"
    aria-label="Style de carte"
  >
    {[
      { id: 'plan', label: 'Plan', Icon: MapIcon },
      { id: 'satellite', label: 'Satellite', Icon: Satellite },
    ].map(({ id, label, Icon }) => {
      const active = mode === id;
      return (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={active}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
            active ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
          }`}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {label}
        </button>
      );
    })}
  </div>
);
