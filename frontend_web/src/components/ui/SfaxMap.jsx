import React, { useEffect, useMemo, useRef, useState } from 'react';

/*
 * Carte statique de Sfax rendue à partir des données OpenStreetMap
 * (public/images/maps). Projection Web Mercator, zoom 14, tuiles
 * x 8679→8682 / y 6502→6504 : voir l'en-tête de ce fichier pour la génération.
 */
const MAP = { zoom: 14, x0: 8679, y0: 6502, cols: 4, rows: 3, width: 2048, height: 1536 };
const IMAGES = {
  light: '/images/maps/sfax-roads-light.webp',
  dark: '/images/maps/sfax-roads-dark.webp',
};

/** Coordonnées normalisées (0..1) d'un point dans l'image de la carte. */
export const project = (lat, lon) => {
  const n = 2 ** MAP.zoom;
  const x = ((lon + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y = ((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * n;
  return { x: (x - MAP.x0) / MAP.cols, y: (y - MAP.y0) / MAP.rows };
};

const inside = (p) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;

/** Cadre (normalisé) englobant les points, au ratio du conteneur. */
const viewport = (points, aspect) => {
  const imgAspect = MAP.width / MAP.height;
  let minX = 0.3;
  let maxX = 0.75;
  let minY = 0.3;
  let maxY = 0.75;
  if (points.length) {
    minX = Math.min(...points.map((p) => p.x));
    maxX = Math.max(...points.map((p) => p.x));
    minY = Math.min(...points.map((p) => p.y));
    maxY = Math.max(...points.map((p) => p.y));
  }
  const pad = 0.06;
  let w = Math.max(maxX - minX + pad * 2, 0.22);
  let h = Math.max(maxY - minY + pad * 2, 0.22);
  // Ajuster au ratio du conteneur (w/h en pixels = aspect)
  const ratio = (w * imgAspect) / h;
  if (ratio < aspect) w = (aspect * h) / imgAspect;
  else h = (w * imgAspect) / aspect;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  // Le cadre tient dans la carte : on le garde à l'intérieur de l'image.
  // Sinon on dézoome (marges couleur de fond) pour que tous les points restent visibles.
  const x = w <= 1 ? Math.min(Math.max(cx - w / 2, 0), 1 - w) : cx - w / 2;
  const y = h <= 1 ? Math.min(Math.max(cy - h / 2, 0), 1 - h) : cy - h / 2;
  return { x, y, w, h };
};

const TONES = {
  green: '#2ecc71',
  orange: '#ff8a3d',
  red: '#c62f35',
  violet: '#8b5cf6',
  grey: '#adb1bb',
  ink: '#1f2a44',
};

/**
 * markers : [{ id, lat, lon, tone, label, number, active }]
 * path    : marqueurs reliés par une ligne verte (itinéraire)
 */
export const SfaxMap = ({
  markers = [],
  path = false,
  variant = 'light',
  aspect = 16 / 9,
  focus,
  onMarkerClick,
  className = '',
  children,
}) => {
  // aspect="fill" : la carte remplit son conteneur (ratio mesuré)
  const ref = useRef(null);
  const [measured, setMeasured] = useState(16 / 9);
  useEffect(() => {
    if (aspect !== 'fill' || !ref.current) return undefined;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setMeasured(width / height);
    });
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [aspect]);
  const ratio = aspect === 'fill' ? measured : aspect;

  const placed = useMemo(
    () => markers.map((m) => ({ ...m, ...project(m.lat, m.lon) })).filter(inside),
    [markers]
  );
  // focus : points supplémentaires à cadrer (sans marqueur)
  const framed = useMemo(
    () => [...placed, ...(focus || []).map((f) => project(f.lat, f.lon)).filter(inside)],
    [placed, focus]
  );
  const vp = useMemo(() => viewport(framed, ratio), [framed, ratio]);
  const pos = (p) => {
    const q = p.lat != null && p.x == null ? project(p.lat, p.lon) : p;
    return { left: `${((q.x - vp.x) / vp.w) * 100}%`, top: `${((q.y - vp.y) / vp.h) * 100}%` };
  };

  return (
    <div
      ref={ref}
      className={`relative overflow-hidden ${variant === 'light' ? 'bg-map' : 'bg-[#252525]'} ${className}`}
      style={aspect === 'fill' ? undefined : { aspectRatio: aspect }}
    >
      <img
        src={IMAGES[variant]}
        alt=""
        aria-hidden="true"
        draggable="false"
        className="absolute max-w-none select-none"
        style={{
          width: `${100 / vp.w}%`,
          height: `${100 / vp.h}%`,
          left: `${(-vp.x / vp.w) * 100}%`,
          top: `${(-vp.y / vp.h) * 100}%`,
        }}
      />

      {path && placed.length > 1 && (
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline
            points={placed.map((p) => `${((p.x - vp.x) / vp.w) * 100},${((p.y - vp.y) / vp.h) * 100}`).join(' ')}
            fill="none"
            stroke="#2ecc71"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}

      {placed.map((m) => {
        const Tag = onMarkerClick ? 'button' : 'span';
        return (
          <Tag
            key={m.id}
            type={onMarkerClick ? 'button' : undefined}
            onClick={onMarkerClick ? () => onMarkerClick(m) : undefined}
            title={m.label}
            aria-label={m.label}
            className="absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
            style={pos(m)}
          >
            {m.number != null ? (
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white"
                style={{ backgroundColor: m.tone === 'green' ? TONES.green : TONES.ink }}
              >
                {m.number}
              </span>
            ) : (
              <span
                className={`block rounded-full border-[3px] border-white transition-transform ${m.active ? 'h-6 w-6 scale-110' : 'h-5 w-5'}`}
                style={{ backgroundColor: TONES[m.tone] || TONES.ink, boxShadow: '0 1px 3px rgba(31,42,68,.35)' }}
              />
            )}
          </Tag>
        );
      })}

      {children && children(pos)}

      <span
        className={`absolute bottom-1.5 right-2 rounded px-1.5 text-[10px] ${
          variant === 'light' ? 'bg-white/80 text-ink-muted' : 'bg-black/40 text-white/60'
        }`}
      >
        © OpenStreetMap
      </span>
    </div>
  );
};
