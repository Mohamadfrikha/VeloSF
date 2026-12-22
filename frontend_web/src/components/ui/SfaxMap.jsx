import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { applyMapTileLayer, MapModeToggle, useMapMode } from './MapModeControl';

/*
 * Carte de Sfax :
 * - Par défaut : vraie carte interactive OpenStreetMap via Leaflet (zoom, déplacement, marqueurs, tracé).
 * - Mode décoratif (`children` fourni, ex. page d'accueil) : fond statique avec superposition personnalisée.
 */
const MAP = { zoom: 14, x0: 8679, y0: 6502, cols: 4, rows: 3, width: 2048, height: 1536 };
const SFAX_CENTER = [34.7406, 10.7603];
const IMAGES = {
  light: '/images/maps/sfax-roads-light.webp',
  dark: '/images/maps/sfax-roads-dark.webp',
};

/** Coordonnées normalisées (0..1) d'un point dans l'image statique. */
export const project = (lat, lon) => {
  const n = 2 ** MAP.zoom;
  const x = ((lon + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y = ((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * n;
  return { x: (x - MAP.x0) / MAP.cols, y: (y - MAP.y0) / MAP.rows };
};

const inside = (p) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;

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
  const ratio = (w * imgAspect) / h;
  if (ratio < aspect) w = (aspect * h) / imgAspect;
  else h = (w * imgAspect) / aspect;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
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

const createMarkerIcon = (m) => {
  if (m.number != null) {
    const bg = m.tone === 'green' ? TONES.green : TONES.ink;
    return L.divIcon({
      className: '',
      html: `<span style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${bg};border:2px solid #ffffff;color:#ffffff;font-size:12px;font-weight:700;box-shadow:0 2px 6px rgba(31,42,68,.35);">${m.number}</span>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  }
  const bg = TONES[m.tone] || TONES.ink;
  const size = m.active ? 24 : 18;
  return L.divIcon({
    className: '',
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:3px solid #ffffff;box-shadow:0 2px 6px rgba(31,42,68,.4);"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

const LeafletSfaxMap = ({
  markers = [],
  path = false,
  aspect = 16 / 9,
  selectedId = null,
  focusTick = 0,
  resetTick = 0,
  selectedZoom = 16,
  onMarkerClick,
  className = '',
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayersRef = useRef([]);
  const layerRef = useRef(null);
  const markerRefs = useRef(new Map());
  const lastBoundsKeyRef = useRef('');
  const lastFocusKeyRef = useRef('');
  const lastResetTickRef = useRef(resetTick);
  const onMarkerClickRef = useRef(onMarkerClick);
  onMarkerClickRef.current = onMarkerClick;
  const [mode, setMode] = useMapMode();

  const validMarkers = useMemo(
    () => markers.filter((m) => Number.isFinite(Number(m.lat)) && Number.isFinite(Number(m.lon))),
    [markers]
  );

  const boundsKey = useMemo(
    () => validMarkers.map((m) => `${Number(m.lat).toFixed(5)},${Number(m.lon).toFixed(5)}`).join('|'),
    [validMarkers]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const map = L.map(el, {
      center: SFAX_CENTER,
      zoom: 13,
      zoomControl: true,
    });
    mapRef.current = map;

    applyMapTileLayer(map, tileLayersRef, mode);

    layerRef.current = L.layerGroup().addTo(map);

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      lastBoundsKeyRef.current = '';
      lastFocusKeyRef.current = '';
      markerRefs.current.clear();
      tileLayersRef.current = [];
      layerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    applyMapTileLayer(mapRef.current, tileLayersRef, mode);
  }, [mode]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markerRefs.current.clear();

    if (path && validMarkers.length > 1) {
      L.polyline(
        validMarkers.map((m) => [Number(m.lat), Number(m.lon)]),
        { color: '#2ecc71', weight: 4, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }
      ).addTo(layer);
    }

    validMarkers.forEach((m) => {
      const marker = L.marker([Number(m.lat), Number(m.lon)], {
        icon: createMarkerIcon(m),
        interactive: true,
      });
      if (m.label) {
        marker.bindTooltip(m.label, { direction: 'top', offset: [0, -10] });
      }
      if (onMarkerClickRef.current) {
        marker.on('click', () => onMarkerClickRef.current?.(m));
      }
      marker.addTo(layer);
      if (m.id != null) {
        markerRefs.current.set(m.id, marker);
      }
    });

    const resetRequested = lastResetTickRef.current !== resetTick;
    if (resetRequested) {
      lastResetTickRef.current = resetTick;
      lastFocusKeyRef.current = '';
    }

    if (lastBoundsKeyRef.current !== boundsKey || resetRequested) {
      lastBoundsKeyRef.current = boundsKey;
      if (validMarkers.length === 1) {
        map.setView([Number(validMarkers[0].lat), Number(validMarkers[0].lon)], 15);
      } else if (validMarkers.length > 1) {
        const bounds = L.latLngBounds(validMarkers.map((m) => [Number(m.lat), Number(m.lon)]));
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
      } else {
        map.setView(SFAX_CENTER, 13);
      }
    }
  }, [validMarkers, path, boundsKey, resetTick]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (selectedId == null) {
      lastFocusKeyRef.current = '';
      return;
    }

    const focusKey = `${selectedId}:${focusTick}`;
    if (lastFocusKeyRef.current === focusKey) return;

    const target = validMarkers.find((m) => m.id === selectedId);
    if (!target) return;

    lastFocusKeyRef.current = focusKey;
    map.flyTo([Number(target.lat), Number(target.lon)], selectedZoom, { duration: 0.6 });
    markerRefs.current.get(selectedId)?.openTooltip();
  }, [selectedId, focusTick, selectedZoom, validMarkers]);

  return (
    <div
      className={`relative z-0 overflow-hidden border border-line bg-page ${className}`}
      style={aspect === 'fill' ? undefined : { aspectRatio: aspect, minHeight: 220 }}
    >
      <div ref={containerRef} className="h-full w-full" style={aspect === 'fill' ? undefined : { minHeight: 220 }} />
      <MapModeToggle mode={mode} onChange={setMode} />
    </div>
  );
};

const StaticSfaxMap = ({
  markers = [],
  path = false,
  variant = 'light',
  aspect = 16 / 9,
  focus,
  onMarkerClick,
  className = '',
  children,
}) => {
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

/**
 * markers : [{ id, lat, lon, tone, label, number, active }]
 * path    : marqueurs reliés par une ligne verte (itinéraire)
 */
export const SfaxMap = (props) =>
  props.children ? <StaticSfaxMap {...props} /> : <LeafletSfaxMap {...props} />;
