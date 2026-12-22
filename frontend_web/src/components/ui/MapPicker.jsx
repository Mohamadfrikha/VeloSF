import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, MapPin } from 'lucide-react';
import { applyMapTileLayer, MapModeToggle, useMapMode } from './MapModeControl';

const SFAX_CENTER = [34.7406, 10.7603];

const selectedPinIcon = () =>
  L.divIcon({
    className: '',
    html: '<span style="display:block;width:24px;height:24px;border-radius:9999px;background:#2ecc71;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(31,42,68,.45);cursor:grab;"></span>',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

const stationDotIcon = () =>
  L.divIcon({
    className: '',
    html: '<span style="display:block;width:12px;height:12px;border-radius:9999px;background:#1f2a44;border:2px solid #ffffff;box-shadow:0 1px 4px rgba(31,42,68,.35);opacity:.8;"></span>',
    iconSize: [12, 12],
    iconAnchor: [6, 6],
  });

const roundCoord = (n) => Number(Number(n).toFixed(6));

/**
 * Carte interactive OpenStreetMap (Leaflet) pour choisir la position d'une station
 * par simple clic ou déplacement du marqueur.
 */
export const MapPicker = ({ lat, lon, onChange, stations = [], currentId, height = 280 }) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayersRef = useRef([]);
  const markerRef = useRef(null);
  const centeredRef = useRef(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [locating, setLocating] = useState(false);
  const [mode, setMode] = useMapMode();

  const hasCoords = Number.isFinite(lat) && Number.isFinite(lon);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const initialCenter = hasCoords ? [lat, lon] : SFAX_CENTER;
    const map = L.map(el, {
      center: initialCenter,
      zoom: 14,
      zoomControl: true,
    });
    mapRef.current = map;

    applyMapTileLayer(map, tileLayersRef, mode);

    // Stations existantes pour éviter les doublons visuels
    stations
      .filter((s) => s.id !== currentId && Number.isFinite(s.latitude) && Number.isFinite(s.longitude))
      .forEach((s) => {
        L.marker([s.latitude, s.longitude], { icon: stationDotIcon(), interactive: true })
          .bindTooltip(s.nom, { direction: 'top', offset: [0, -6] })
          .addTo(map);
      });

    const placeMarker = (latVal, lonVal) => {
      if (markerRef.current) {
        markerRef.current.setLatLng([latVal, lonVal]);
        return;
      }
      const m = L.marker([latVal, lonVal], { icon: selectedPinIcon(), draggable: true }).addTo(map);
      m.on('dragend', () => {
        const pos = m.getLatLng();
        onChangeRef.current?.({ lat: roundCoord(pos.lat), lon: roundCoord(pos.lng) });
      });
      markerRef.current = m;
    };

    if (hasCoords) {
      placeMarker(lat, lon);
      centeredRef.current = true;
    }

    map.on('click', (e) => {
      centeredRef.current = true;
      const next = { lat: roundCoord(e.latlng.lat), lon: roundCoord(e.latlng.lng) };
      placeMarker(next.lat, next.lon);
      onChangeRef.current?.(next);
    });

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      centeredRef.current = false;
      tileLayersRef.current = [];
      markerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
    // Initialisation unique à l'ouverture de la modale
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    applyMapTileLayer(mapRef.current, tileLayersRef, mode);
  }, [mode]);

  // Synchronise le marqueur si les coordonnées arrivent après le premier rendu ou via géolocalisation
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !hasCoords) return;
    if (!centeredRef.current) {
      map.setView([lat, lon], Math.max(map.getZoom(), 14));
      centeredRef.current = true;
    }
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lon]);
    } else {
      const m = L.marker([lat, lon], { icon: selectedPinIcon(), draggable: true }).addTo(map);
      m.on('dragend', () => {
        const pos = m.getLatLng();
        onChangeRef.current?.({ lat: roundCoord(pos.lat), lon: roundCoord(pos.lng) });
      });
      markerRef.current = m;
    }
  }, [lat, lon, hasCoords]);

  const useMyLocation = () => {
    if (!navigator.geolocation || !mapRef.current) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: roundCoord(pos.coords.latitude), lon: roundCoord(pos.coords.longitude) };
        mapRef.current?.setView([next.lat, next.lon], 16);
        onChangeRef.current?.(next);
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-2">
      <div className="relative z-0 overflow-hidden rounded-xl border border-line bg-page">
        <div ref={containerRef} style={{ height }} className="w-full cursor-crosshair" />
        <MapModeToggle mode={mode} onChange={setMode} />
        {'geolocation' in navigator && (
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            title="Centrer sur ma position"
            className="absolute right-2.5 top-2.5 z-[1000] inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink shadow-sm hover:bg-page focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 disabled:opacity-60"
          >
            <LocateFixed className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            {locating ? 'Localisation…' : 'Ma position'}
          </button>
        )}
      </div>
      <p className="flex items-center gap-1.5 text-xs text-ink-muted">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
        {hasCoords ? (
          <span>
            Position sélectionnée : <strong className="text-ink">{lat.toFixed(6)}, {lon.toFixed(6)}</strong> · cliquez ou déplacez le marqueur pour ajuster.
          </span>
        ) : (
          <span>Cliquez sur la carte pour placer la station.</span>
        )}
      </p>
    </div>
  );
};
