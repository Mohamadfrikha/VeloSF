import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Search } from 'lucide-react';
import { ClientTitle } from '../../layouts/ClientLayout';
import { Button } from '../../components/ui/Button';
import { EmptyState, Notice, StatusPill } from '../../components/ui/Display';
import { Loader } from '../../components/ui/Loader';
import { SfaxMap } from '../../components/ui/SfaxMap';
import { useData } from '../../hooks/useData';
import { useGeolocation } from '../../hooks/useGeolocation';
import { stationsApi, velosApi } from '../../services/resources';
import { computeStationStats } from '../../utils/stations';
import { distanceMeters, formatDistance } from '../../utils/formatters';

const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

export const StationsPage = () => {
  const navigate = useNavigate();
  const position = useGeolocation();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [focusTick, setFocusTick] = useState(0);
  const [resetTick, setResetTick] = useState(0);
  const { data, loading, error } = useData(() => Promise.all([stationsApi.list(), velosApi.list()]));

  const selectStation = (id) => {
    setSelectedId(id);
    setFocusTick((t) => t + 1);
  };

  const resetZoom = () => {
    setSelectedId(null);
    setResetTick((t) => t + 1);
  };

  const stations = useMemo(() => {
    if (!data) return [];
    const [list, velos] = data;
    const stats = computeStationStats(list, velos);
    return list
      .filter((s) => s.est_active)
      .map((s) => ({
        ...s,
        stat: stats[s.id],
        distance: position ? distanceMeters(position, { lat: s.latitude, lon: s.longitude }) : null,
      }))
      .sort((a, b) => (a.distance != null && b.distance != null ? a.distance - b.distance : a.nom.localeCompare(b.nom, 'fr')));
  }, [data, position]);

  const visible = stations.filter((s) =>
    `${s.nom} ${s.adresse}`.toLowerCase().includes(query.trim().toLowerCase())
  );
  const activeId = selectedId ?? visible[0]?.id;

  return (
    <div className="mx-auto max-w-md md:max-w-none">
      <ClientTitle title="Stations proches" subtitle="Choisissez une station proche." />

      <label className="relative mb-4 block md:max-w-md">
        <span className="sr-only">Rechercher une station</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher une station…"
          className="h-12 w-full rounded-xl border border-line bg-white pl-12 pr-4 text-[15px] outline-none placeholder:text-ink-subtle focus:border-brand focus:ring-4 focus:ring-brand/15"
        />
      </label>

      {error && <Notice tone="error" className="mb-4">{error}</Notice>}
      {loading ? (
        <Loader label="Chargement des stations…" />
      ) : (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-start">
          <div className="space-y-2 md:sticky md:top-24 md:order-2">
            <SfaxMap
              className="rounded-2xl"
              aspect={2.75}
              selectedId={selectedId}
              focusTick={focusTick}
              resetTick={resetTick}
              markers={visible.map((s) => ({
                id: s.id,
                lat: s.latitude,
                lon: s.longitude,
                tone: s.stat.tone,
                label: s.nom,
                active: s.id === activeId,
              }))}
              onMarkerClick={(m) => selectStation(m.id)}
            />
            {selectedId != null && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={resetZoom}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Voir toutes les stations
                </button>
              </div>
            )}
          </div>

          <div className="space-y-3 md:order-1">
            {visible.length === 0 && (
              <EmptyState icon={MapPin} title="Aucune station trouvée">
                Essayez un autre nom ou une autre adresse.
              </EmptyState>
            )}
            {visible.map((s) => {
              const active = s.id === activeId;
              return (
                <div
                  key={s.id}
                  className={`rounded-2xl border bg-white transition-colors ${active ? 'border-2 border-brand' : 'border-line'}`}
                >
                  <button
                    type="button"
                    onClick={() => selectStation(s.id)}
                    className="flex w-full items-start justify-between gap-3 px-[18px] pt-[18px] text-left focus:outline-none"
                    aria-expanded={active}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[17px] font-semibold text-ink">{s.nom}</span>
                      <span className="mt-1 block text-sm text-ink-muted">
                        {plural(s.stat.dispo, 'vélo')} · {s.stat.libres > 1 ? `${s.stat.libres} places libres` : `${s.stat.libres} place libre`}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-2">
                      <StatusPill tone={s.stat.tone}>{s.stat.label}</StatusPill>
                      {s.distance != null && <span className="text-[13px] text-ink-muted">{formatDistance(s.distance)}</span>}
                    </span>
                  </button>
                  <div className="px-[18px] pb-[18px] pt-3">
                    {active && (
                      <Button
                        variant="success"
                        block
                        disabled={!s.stat.dispo}
                        onClick={() => navigate(`/espace/stations/${s.id}`)}
                      >
                        {s.stat.dispo ? `Voir les vélos (${s.stat.dispo})` : 'Aucun vélo disponible'}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
