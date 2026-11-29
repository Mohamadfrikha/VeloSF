import React, { useMemo, useState } from 'react';
import { Eye, Route, Search } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { Card, InfoTile, Notice, PageHeader, statusPill } from '../../components/ui/Display';
import { Select } from '../../components/ui/Form';
import { Modal } from '../../components/ui/Modal';
import { byId, useData } from '../../hooks/useData';
import { cartesApi, locationsApi, stationsApi, utilisateursApi, velosApi } from '../../services/resources';
import { LOCATION_STATUTS } from '../../utils/constants';
import { formatDateTimeShort, formatDuration, shortCode } from '../../utils/formatters';
import { stationCodes } from '../../utils/stations';

const PERIODES = [
  { value: '7', label: '7 derniers jours' },
  { value: '30', label: '30 derniers jours' },
  { value: 'all', label: 'Tout l’historique' },
];

const BALANCE_THRESHOLD = 4;
const balanceLabel = (solde) => {
  if (solde > BALANCE_THRESHOLD) return { label: 'Excédent', cls: 'text-violet' };
  if (solde < -BALANCE_THRESHOLD) return { label: 'Déficit', cls: 'text-danger' };
  return { label: 'Équilibrée', cls: 'text-brand' };
};

const filterInput =
  'h-11 w-full rounded-xl border border-line bg-white text-sm outline-none placeholder:text-ink-muted focus:border-brand focus:ring-4 focus:ring-brand/15';

export const MouvementsPage = () => {
  const { data, loading, error } = useData(() =>
    Promise.all([locationsApi.list(), stationsApi.list(), velosApi.list(), cartesApi.list(), utilisateursApi.list()])
  );
  const [locations = [], stations = [], velos = [], cartes = [], utilisateurs = []] = data || [];
  const [query, setQuery] = useState('');
  const [periode, setPeriode] = useState('7');
  const [stationId, setStationId] = useState('');
  const [statut, setStatut] = useState('');
  const [viewing, setViewing] = useState(null);

  const maps = useMemo(
    () => ({
      stations: byId(stations),
      velos: byId(velos),
      cartes: byId(cartes),
      users: byId(utilisateurs),
      codes: stationCodes(stations),
    }),
    [stations, velos, cartes, utilisateurs]
  );

  const userOf = (loc) => {
    const carte = maps.cartes[loc.carte_id];
    const user = carte && maps.users[carte.utilisateur_id];
    return {
      nom: user?.nom_complet || carte?.numero_carte || '—',
      type: carte?.type_carte === 'TEMPORAIRE' ? 'Occasionnel' : 'Abonné',
    };
  };

  const inPeriod = useMemo(() => {
    if (periode === 'all') return locations;
    const since = Date.now() - Number(periode) * 86400000;
    return locations.filter((l) => new Date(l.date_depart).getTime() >= since);
  }, [locations, periode]);

  const balances = useMemo(
    () =>
      [...stations]
        .sort((a, b) => maps.codes[a.id].localeCompare(maps.codes[b.id]))
        .map((s) => {
          const departs = inPeriod.filter((l) => l.station_depart_id === s.id).length;
          const arrivees = inPeriod.filter((l) => l.station_arrivee_id === s.id).length;
          return { station: s, departs, arrivees, solde: arrivees - departs };
        }),
    [stations, inPeriod, maps.codes]
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...inPeriod]
      .filter((l) => !stationId || l.station_depart_id === stationId || l.station_arrivee_id === stationId)
      .filter((l) => !statut || l.statut === statut)
      .filter((l) => {
        if (!q) return true;
        const u = userOf(l);
        return `${maps.velos[l.velo_id]?.numero_serie || ''} ${u.nom}`.toLowerCase().includes(q);
      })
      .sort((a, b) => new Date(b.date_depart) - new Date(a.date_depart));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inPeriod, stationId, statut, query, maps]);

  const stationLabel = (id) => (id ? maps.codes[id] || '—' : '—');
  const periodeLabel = PERIODES.find((p) => p.value === periode).label;

  const columns = [
    { key: 'code', header: 'N° location', className: 'whitespace-nowrap font-semibold text-ink', render: (l) => shortCode('LOC', l.id) },
    { key: 'velo', header: 'Vélo', render: (l) => maps.velos[l.velo_id]?.numero_serie || '—' },
    {
      key: 'user',
      header: 'Utilisateur',
      render: (l) => {
        const u = userOf(l);
        return `${u.nom} · ${u.type}`;
      },
    },
    { key: 'depart', header: 'Départ', render: (l) => stationLabel(l.station_depart_id) },
    { key: 'arrivee', header: 'Arrivée', render: (l) => stationLabel(l.station_arrivee_id) },
    { key: 'debut', header: 'Début', render: (l) => formatDateTimeShort(l.date_depart) },
    { key: 'duree', header: 'Durée', render: (l) => formatDuration(l.date_depart, l.date_retour) },
    { key: 'statut', header: 'Statut', render: (l) => statusPill(LOCATION_STATUTS, l.statut) },
    {
      key: 'detail',
      header: 'Détail',
      render: (l) => <IconButton icon={Eye} label="Voir le détail" onClick={() => setViewing(l)} />,
    },
  ];

  return (
    <>
      <PageHeader
        title="Mouvements de location"
        subtitle="Historique des locations et restitutions, pour préparer les itinéraires."
        actions={
          <Button icon={Route} to="/responsable/itineraires?nouveau=1">
            Préparer un itinéraire
          </Button>
        }
      />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[400px_210px_210px_210px]">
        <label className="relative block">
          <span className="sr-only">Rechercher un vélo ou un utilisateur</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un vélo ou un utilisateur…" className={`${filterInput} pl-4 pr-11`} />
          <Search className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink" aria-hidden="true" />
        </label>
        <Select aria-label="Période" value={periode} onChange={(e) => setPeriode(e.target.value)} className="!h-11 !bg-white">
          {PERIODES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </Select>
        <Select aria-label="Station" value={stationId} onChange={(e) => setStationId(e.target.value)} className="!h-11 !bg-white">
          <option value="">Toutes les stations</option>
          {stations.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nom}
            </option>
          ))}
        </Select>
        <Select aria-label="Statut" value={statut} onChange={(e) => setStatut(e.target.value)} className="!h-11 !bg-white">
          <option value="">Tous les statuts</option>
          {Object.entries(LOCATION_STATUTS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </Select>
      </div>

      <Card className="mt-6 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-ink">Solde des mouvements par station</h2>
          <p className="text-[13px] text-ink-muted">{periodeLabel} · arrivées − départs</p>
        </div>
        <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
          {balances.map(({ station, departs, arrivees, solde }) => {
            const b = balanceLabel(solde);
            return (
              <div key={station.id} className="min-w-[220px] flex-1 rounded-xl bg-page px-4 py-3.5">
                <p className="truncate text-[13px] font-semibold text-ink">
                  {maps.codes[station.id]} · {station.nom}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Départs {departs} · Arrivées {arrivees}
                </p>
                <p className="mt-2 flex items-baseline gap-2">
                  <span className={`text-[22px] font-bold ${b.cls}`}>
                    {solde > 0 ? '+' : solde < 0 ? '−' : ''}
                    {Math.abs(solde)}
                  </span>
                  <span className={`text-xs ${b.cls}`}>{b.label}</span>
                </p>
              </div>
            );
          })}
          {!balances.length && !loading && <p className="text-sm text-ink-muted">Aucune station.</p>}
        </div>
      </Card>

      <DataTable
        className="mt-6"
        columns={columns}
        rows={rows}
        loading={loading}
        minWidth={1100}
        empty={{ title: 'Aucune location sur cette période' }}
      />

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing && shortCode('LOC', viewing.id)} description="Détail de la location">
        {viewing && (
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoTile label="Vélo">{maps.velos[viewing.velo_id]?.numero_serie || '—'}</InfoTile>
            <InfoTile label="Utilisateur">
              {userOf(viewing).nom} · {userOf(viewing).type}
            </InfoTile>
            <InfoTile label="Carte">{maps.cartes[viewing.carte_id]?.numero_carte || '—'}</InfoTile>
            <InfoTile label="Statut">{LOCATION_STATUTS[viewing.statut]?.label}</InfoTile>
            <InfoTile label="Départ">
              {maps.stations[viewing.station_depart_id]?.nom || '—'} · {formatDateTimeShort(viewing.date_depart)}
            </InfoTile>
            <InfoTile label="Arrivée">
              {viewing.station_arrivee_id
                ? `${maps.stations[viewing.station_arrivee_id]?.nom || '—'} · ${formatDateTimeShort(viewing.date_retour)}`
                : 'En cours'}
            </InfoTile>
            <InfoTile label="Durée">{formatDuration(viewing.date_depart, viewing.date_retour)}</InfoTile>
          </div>
        )}
      </Modal>
    </>
  );
};
