import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable, RowActions } from '../../components/ui/DataTable';
import { InfoTile, Notice, PageHeader, StatTile, StatusPill } from '../../components/ui/Display';
import { Select } from '../../components/ui/Form';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { SfaxMap } from '../../components/ui/SfaxMap';
import { StationModal } from '../../components/forms/EntityModals';
import { useAction, useData } from '../../hooks/useData';
import { stationsApi, velosApi } from '../../services/resources';
import { computeStationStats, isImbalanced, STATION_ETATS, stationCodes } from '../../utils/stations';

const listNames = (names) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}`;

export const StationsPage = () => {
  const [params, setParams] = useSearchParams();
  const { data, loading, error, reload } = useData(() => Promise.all([stationsApi.list(), velosApi.list()]));
  const [stations = [], velos = []] = data || [];
  const [query, setQuery] = useState('');
  const [etat, setEtat] = useState('');
  const [modal, setModal] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const del = useAction();

  useEffect(() => {
    if (params.get('nouveau') === '1') {
      setModal({ station: null });
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const stats = useMemo(() => computeStationStats(stations, velos), [stations, velos]);
  const codes = useMemo(() => stationCodes(stations), [stations]);
  const rows = useMemo(
    () =>
      [...stations]
        .sort((a, b) => codes[a.id].localeCompare(codes[b.id]))
        .filter((s) => `${s.nom} ${s.adresse} ${codes[s.id]}`.toLowerCase().includes(query.trim().toLowerCase()))
        .filter((s) => !etat || stats[s.id].etat === etat),
    [stations, codes, stats, query, etat]
  );

  const actives = stations.filter((s) => s.est_active);
  const totals = actives.reduce(
    (acc, s) => ({ dispo: acc.dispo + stats[s.id].dispo, libres: acc.libres + stats[s.id].libres }),
    { dispo: 0, libres: 0 }
  );
  const imbalanced = actives.filter((s) => isImbalanced(stats[s.id]));
  const manque = imbalanced.filter((s) => stats[s.id].etat !== 'PLEINE').map((s) => s.nom);
  const pleines = imbalanced.filter((s) => stats[s.id].etat === 'PLEINE').map((s) => s.nom);

  const columns = [
    { key: 'code', header: 'N° station', className: 'whitespace-nowrap font-semibold text-ink', render: (s) => codes[s.id] },
    { key: 'nom', header: 'Nom' },
    { key: 'adresse', header: 'Adresse' },
    { key: 'capacite', header: 'Capacité' },
    { key: 'dispo', header: 'Vélos dispo.', render: (s) => stats[s.id].dispo },
    { key: 'etat', header: 'État', render: (s) => <StatusPill tone={stats[s.id].tone}>{stats[s.id].label}</StatusPill> },
    {
      key: 'actions',
      header: 'Actions',
      render: (s) => (
        <RowActions>
          <IconButton icon={Pencil} label="Modifier" onClick={() => setModal({ station: s })} />
          <IconButton icon={Eye} label="Voir" onClick={() => setViewing(s)} />
          <IconButton
            icon={Trash2}
            label="Supprimer"
            tone="danger"
            onClick={() => {
              del.reset();
              setDeleting(s);
            }}
          />
        </RowActions>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Stations"
        subtitle="Gérez les stations et leur capacité d’accueil."
        actions={
          <Button icon={Plus} onClick={() => setModal({ station: null })}>
            Ajouter une station
          </Button>
        }
      />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile tone="ink" label="Stations actives" value={actives.length} />
        <StatTile tone="green" label="Vélos disponibles" value={totals.dispo} />
        <StatTile tone="orange" label="Places libres" value={totals.libres} />
        <StatTile tone="orange" label="Stations en déséquilibre" value={imbalanced.length} />
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <label className="relative block sm:w-[400px]">
          <span className="sr-only">Rechercher une station</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une station…"
            className="h-11 w-full rounded-xl border border-line bg-white pl-4 pr-11 text-sm outline-none placeholder:text-ink-muted focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
          <Search className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink" aria-hidden="true" />
        </label>
        <Select value={etat} onChange={(e) => setEtat(e.target.value)} className="!h-11 !bg-white sm:!w-[210px]" aria-label="Filtrer par état">
          <option value="">Tous les états</option>
          {Object.entries(STATION_ETATS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </Select>
      </div>

      {imbalanced.length > 0 && (
        <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-warning-line bg-warning-bg px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-3">
            <AlertTriangle className="mt-1 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <p className="text-[15px] font-semibold text-ink">
                {imbalanced.length} station{imbalanced.length > 1 ? 's' : ''} en déséquilibre
              </p>
              <p className="mt-0.5 text-[13px] text-ink">
                {manque.length > 0 && `${listNames(manque)} manque${manque.length > 1 ? 'nt' : ''} de vélos`}
                {manque.length > 0 && pleines.length > 0 && ' ; '}
                {pleines.length > 0 && `${listNames(pleines)} ${pleines.length > 1 ? 'sont pleines' : 'est pleine'}`}. Créez un ordre de mission
                pour répartir les vélos.
              </p>
            </div>
          </div>
          <Button to="/responsable/missions?nouveau=1" icon={Plus} className="self-start lg:self-auto">
            Créer un ordre de mission
          </Button>
        </div>
      )}

      <DataTable className="mt-5" columns={columns} rows={rows} loading={loading} minWidth={900} empty={{ title: 'Aucune station', text: 'Ajoutez la première station du réseau.' }} />

      <StationModal
        open={!!modal}
        station={modal?.station}
        stations={stations}
        onClose={() => setModal(null)}
        onSaved={() => {
          setModal(null);
          reload({ silent: true });
        }}
      />

      <Modal open={!!viewing} onClose={() => setViewing(null)} size="lg" title={viewing?.nom} description={viewing ? `${codes[viewing.id]} · ${viewing.adresse}` : ''}>
        {viewing && (
          <div className="space-y-4">
            <SfaxMap
              className="rounded-xl"
              aspect={2.4}
              markers={[{ id: viewing.id, lat: viewing.latitude, lon: viewing.longitude, tone: stats[viewing.id].tone, label: viewing.nom }]}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <InfoTile label="Capacité">{viewing.capacite} bornes</InfoTile>
              <InfoTile label="Vélos disponibles">{stats[viewing.id].dispo}</InfoTile>
              <InfoTile label="Places libres">{stats[viewing.id].libres}</InfoTile>
            </div>
            <p className="text-[13px] text-ink-muted">
              Vélos présents :{' '}
              {velos
                .filter((v) => v.station_id === viewing.id && v.statut !== 'RETIRE')
                .map((v) => v.numero_serie)
                .join(', ') || 'aucun'}
            </p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Supprimer cette station ?"
        subtitle="Cette action est définitive."
        confirmLabel="Supprimer"
        loading={del.loading}
        error={del.error}
        onConfirm={async () => {
          const ok = await del.run(() => stationsApi.remove(deleting.id));
          if (ok) {
            setDeleting(null);
            reload({ silent: true });
          }
        }}
      >
        La station <strong>{deleting?.nom}</strong> sera supprimée. Une station liée à des vélos ou à des locations ne peut pas être supprimée :
        désactivez-la plutôt.
      </ConfirmDialog>
    </>
  );
};
