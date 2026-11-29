import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bike, Search } from 'lucide-react';
import { ClientTitle } from '../../layouts/ClientLayout';
import { Button } from '../../components/ui/Button';
import { EmptyState, Notice, StatusPill } from '../../components/ui/Display';
import { Loader } from '../../components/ui/Loader';
import { byId, useData } from '../../hooks/useData';
import { stationsApi, typesVeloApi, velosApi } from '../../services/resources';

export const StationVelosPage = () => {
  const { stationId } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const { data, loading, error } = useData(
    () => Promise.all([stationsApi.get(stationId), velosApi.list(), typesVeloApi.list()]),
    [stationId]
  );

  const [station, velos, types] = data || [null, [], []];
  const typesById = useMemo(() => byId(types), [types]);
  const dispo = useMemo(
    () => (velos || []).filter((v) => v.station_id === stationId && v.statut === 'DISPONIBLE'),
    [velos, stationId]
  );
  const visible = dispo.filter((v) =>
    `${typesById[v.type_velo_id]?.nom || ''} ${v.couleur}`.toLowerCase().includes(query.trim().toLowerCase())
  );
  const activeId = selectedId ?? visible[0]?.id;

  if (loading) return <Loader />;

  return (
    <div className="mx-auto max-w-md md:max-w-3xl">
      <Link to="/espace/stations" className="mb-3 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Toutes les stations
      </Link>
      {error ? (
        <Notice tone="error">{error}</Notice>
      ) : (
        <>
          <ClientTitle
            title={station?.nom}
            subtitle={`${dispo.length} vélo${dispo.length > 1 ? 's' : ''} disponible${dispo.length > 1 ? 's' : ''} · choisissez-en un.`}
          />
          <label className="relative mb-4 block">
            <span className="sr-only">Filtrer par type de vélo</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrer par type de vélo…"
              className="h-12 w-full rounded-xl border border-line bg-white pl-12 pr-4 text-[15px] outline-none placeholder:text-ink-subtle focus:border-brand focus:ring-4 focus:ring-brand/15"
            />
          </label>

          {visible.length === 0 ? (
            <EmptyState icon={Bike} title="Aucun vélo disponible" action={<Button to="/espace/stations" variant="secondary">Choisir une autre station</Button>}>
              Les vélos de cette station sont tous loués ou en maintenance.
            </EmptyState>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {visible.map((v) => {
                const active = v.id === activeId;
                return (
                  <div key={v.id} className={`rounded-2xl border bg-white ${active ? 'border-2 border-brand' : 'border-line'}`}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(v.id)}
                      className="flex w-full items-start justify-between gap-3 px-[18px] pt-[18px] text-left focus:outline-none"
                    >
                      <span>
                        <span className="block text-[17px] font-semibold text-ink">{v.numero_serie}</span>
                        <span className="mt-1 block text-sm text-ink-muted">
                          {typesById[v.type_velo_id]?.nom || 'Vélo'} · {v.couleur}
                        </span>
                      </span>
                      <StatusPill tone="green">Disponible</StatusPill>
                    </button>
                    <div className="px-[18px] pb-[18px] pt-3">
                      {active && (
                        <Button variant="success" block onClick={() => navigate(`/espace/location?velo=${v.id}`)}>
                          Choisir ce vélo
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
