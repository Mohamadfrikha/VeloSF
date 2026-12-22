import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Card, Dot, EmptyState, Notice, PageHeader, StatTile, StatusPill, statusPill } from '../../components/ui/Display';
import { Loader } from '../../components/ui/Loader';
import { SfaxMap } from '../../components/ui/SfaxMap';
import { byId, useData } from '../../hooks/useData';
import { useAuth } from '../../context/AuthContext';
import { missionsApi, reclamationsApi, reparationsApi, stationsApi, velosApi } from '../../services/resources';
import { MISSION_STATUTS } from '../../utils/constants';
import { formatDate, objetReclamation, shortCode } from '../../utils/formatters';
import { reclamationStatus, reparationsByReclamation } from '../../utils/reclamations';
import { computeStationStats, isImbalanced, STATION_ETATS } from '../../utils/stations';

const SectionLink = ({ to, children }) => (
  <Link to={to} className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink hover:underline">
    {children} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
  </Link>
);

export const DashboardPage = () => {
  const { user } = useAuth();
  const [selectedStationId, setSelectedStationId] = useState(null);
  const [focusTick, setFocusTick] = useState(0);
  const [resetTick, setResetTick] = useState(0);
  const { data, loading, error } = useData(() =>
    Promise.all([velosApi.list(), stationsApi.list(), reclamationsApi.list(), reparationsApi.list(), missionsApi.list()])
  );
  const [velos = [], stations = [], reclamations = [], reparations = [], missions = []] = data || [];

  const selectStation = (id) => {
    setSelectedStationId(id);
    setFocusTick((t) => t + 1);
  };

  const resetZoom = () => {
    setSelectedStationId(null);
    setResetTick((t) => t + 1);
  };

  const stats = useMemo(() => computeStationStats(stations, velos), [stations, velos]);
  const velosById = useMemo(() => byId(velos), [velos]);
  const reps = useMemo(() => reparationsByReclamation(reparations), [reparations]);
  const count = (statut) => velos.filter((v) => v.statut === statut).length;
  const actives = stations.filter((s) => s.est_active);
  const toWatch = actives.filter((s) => isImbalanced(stats[s.id]));
  const aEtudier = reclamations.filter((r) => reclamationStatus(r, reps[r.id], velosById[r.velo_id]) === 'A_ETUDIER');
  const ordres = missions.filter((m) => m.statut === 'EN_ATTENTE' || m.statut === 'EN_COURS');

  return (
    <>
      <PageHeader
        title={`Bonjour${user?.prenom ? ` ${user.prenom}` : ''}`}
        subtitle="Vue d’ensemble du parc VéloSF aujourd’hui."
      />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}
      {loading ? (
        <Loader />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile tone="green" label="Vélos disponibles" value={count('DISPONIBLE')} />
            <StatTile tone="blue" label="En location" value={count('LOUE')} />
            <StatTile tone="orange" label="En panne ou en réparation" value={count('EN_PANNE') + count('EN_REPARATION')} />
            <StatTile tone="orange" label="Stations en déséquilibre" value={toWatch.length} />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <Card className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[15px] font-semibold text-ink">Réseau de stations</h2>
                <div className="flex items-center gap-4">
                  {selectedStationId != null && (
                    <button
                      type="button"
                      onClick={resetZoom}
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      Voir tout le réseau
                    </button>
                  )}
                  <SectionLink to="/responsable/stations">Gérer les stations</SectionLink>
                </div>
              </div>
              <SfaxMap
                className="mt-4 rounded-xl"
                aspect={16 / 9}
                selectedId={selectedStationId}
                focusTick={focusTick}
                resetTick={resetTick}
                markers={actives.map((s) => ({
                  id: s.id,
                  lat: s.latitude,
                  lon: s.longitude,
                  tone: stats[s.id].tone,
                  label: `${s.nom} · ${stats[s.id].label}`,
                  active: s.id === selectedStationId,
                }))}
                onMarkerClick={(m) => selectStation(m.id)}
              />
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink-muted">
                {['DISPONIBLE', 'STOCK_FAIBLE', 'VIDE', 'PLEINE'].map((k) => (
                  <span key={k} className="inline-flex items-center gap-1.5">
                    <Dot tone={STATION_ETATS[k].tone} /> {STATION_ETATS[k].label}
                  </span>
                ))}
              </div>
              {actives.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                  {actives.map((s) => {
                    const selected = selectedStationId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => selectStation(s.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                          selected
                            ? 'border-brand bg-brand/10 text-ink'
                            : 'border-line bg-page text-ink-muted hover:border-ink-subtle hover:text-ink'
                        }`}
                      >
                        <Dot tone={stats[s.id].tone} />
                        <span>{s.nom}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </Card>

            <div className="space-y-6">
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-semibold text-ink">Réclamations à étudier</h2>
                  <SectionLink to="/responsable/reclamations">Tout voir</SectionLink>
                </div>
                {aEtudier.length === 0 ? (
                  <EmptyState title="Aucune réclamation en attente" />
                ) : (
                  <ul className="mt-3 divide-y divide-line">
                    {aEtudier.slice(0, 5).map((r) => (
                      <li key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <span className="min-w-0 truncate">
                          <span className="font-semibold text-ink">{shortCode('REC', r.id)}</span>
                          <span className="text-ink-muted"> · {objetReclamation(r.diagnostic)} · {velosById[r.velo_id]?.numero_serie}</span>
                        </span>
                        <span className="shrink-0 text-xs text-ink-muted">{formatDate(r.date_reclamation)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-semibold text-ink">Ordres de mission ouverts</h2>
                  <SectionLink to="/responsable/missions">Tout voir</SectionLink>
                </div>
                {ordres.length === 0 ? (
                  <EmptyState title="Aucun ordre en attente" />
                ) : (
                  <ul className="mt-3 divide-y divide-line">
                    {ordres.slice(0, 5).map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <span className="min-w-0 truncate">
                          <span className="font-semibold text-ink">{shortCode('OM', m.id)}</span>
                          <span className="text-ink-muted"> · {formatDate(m.date_debut)}</span>
                        </span>
                        {statusPill(MISSION_STATUTS, m.statut)}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              {toWatch.length > 0 && (
                <Card className="p-5">
                  <h2 className="text-[15px] font-semibold text-ink">Stations à rééquilibrer</h2>
                  <ul className="mt-3 divide-y divide-line">
                    {toWatch.map((s) => {
                      const selected = selectedStationId === s.id;
                      return (
                        <li key={s.id}>
                          <button
                            type="button"
                            onClick={() => selectStation(s.id)}
                            className={`flex w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-left text-sm transition-colors ${
                              selected ? 'bg-brand/10 font-semibold' : 'hover:bg-page'
                            }`}
                          >
                            <span className="truncate text-ink">{s.nom}</span>
                            <StatusPill tone={stats[s.id].tone}>{stats[s.id].label}</StatusPill>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
};
