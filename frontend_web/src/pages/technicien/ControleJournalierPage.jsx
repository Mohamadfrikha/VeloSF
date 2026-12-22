import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, ClipboardCheck, Eye } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { Card, EmptyState, Notice, PageHeader, StatusPill } from '../../components/ui/Display';
import { Field, Select, Textarea } from '../../components/ui/Form';
import { ReclamationModal } from '../../components/forms/ReclamationModal';
import { byId, useData } from '../../hooks/useData';
import { reclamationsApi, reparationsApi, stationsApi, typesVeloApi, utilisateursApi, velosApi } from '../../services/resources';
import { formatTime } from '../../utils/formatters';
import { openReclamationVeloIds } from '../../utils/reclamations';
import { stationCodes } from '../../utils/stations';

/* Points de contrôle : la première option est l'état conforme. */
const CHECKS = [
  { key: 'freins', label: 'Freins', type: 'Freins', options: ['Conformes', 'Usés', 'Défaillants'] },
  { key: 'pneus', label: 'Pneus', type: 'Pneus', options: ['Usure normale', 'Usés', 'Crevés'] },
  { key: 'eclairage', label: 'Éclairage', type: 'Éclairage', options: ['Fonctionnel', 'Feu avant défectueux', 'Feu arrière défectueux'] },
];
const initialChecks = () => Object.fromEntries(CHECKS.map((c) => [c.key, c.options[0]]));

// Les validations « bon état » du jour sont conservées sur l'appareil du technicien.
const todayKey = () => `velosf_controles_${new Date().toISOString().slice(0, 10)}`;
const readControls = () => {
  try {
    return JSON.parse(localStorage.getItem(todayKey())) || {};
  } catch {
    return {};
  }
};

export const ControleJournalierPage = () => {
  const { data, loading, error, reload } = useData(() =>
    Promise.all([
      utilisateursApi.me(),
      stationsApi.list(),
      velosApi.list(),
      typesVeloApi.list(),
      reclamationsApi.list(),
      reparationsApi.list(),
    ])
  );
  const [me, stations = [], velos = [], types = [], reclamations = [], reparations = []] = data || [];
  const blockedVeloIds = useMemo(
    () => openReclamationVeloIds(reclamations, reparations, velos),
    [reclamations, reparations, velos]
  );
  const sortedStations = useMemo(() => [...stations].filter((s) => s.est_active).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')), [stations]);
  const codes = useMemo(() => stationCodes(stations), [stations]);
  const typesById = useMemo(() => byId(types), [types]);

  const [stationId, setStationId] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [checks, setChecks] = useState(initialChecks);
  const [observations, setObservations] = useState('');
  const [controls, setControls] = useState(readControls);
  const [reclaming, setReclaming] = useState(null);

  const currentStation = stationId || sortedStations[0]?.id || '';
  const atStation = useMemo(
    () =>
      velos
        .filter((v) => v.station_id === currentStation && v.statut !== 'RETIRE')
        .sort((a, b) => a.numero_serie.localeCompare(b.numero_serie)),
    [velos, currentStation]
  );
  const selected = atStation.find((v) => v.id === selectedId) || atStation[0];

  useEffect(() => {
    setChecks(initialChecks());
    setObservations('');
  }, [selected?.id]);

  const etatOf = (v) => {
    if (v.statut === 'EN_PANNE') return { label: 'Panne signalée', tone: 'orange' };
    if (v.statut === 'EN_REPARATION') return { label: 'En réparation', tone: 'orange' };
    if (controls[v.id]) return { label: 'Bon état', tone: 'green' };
    return { label: 'À contrôler', tone: 'grey' };
  };

  const failing = CHECKS.filter((c) => checks[c.key] !== c.options[0]);
  const allGood = failing.length === 0;

  const validate = () => {
    const next = { ...readControls(), [selected.id]: new Date().toISOString() };
    localStorage.setItem(todayKey(), JSON.stringify(next));
    setControls(next);
  };

  const openReclamation = () => {
    const constats = failing.map((c) => `${c.label} : ${checks[c.key].toLowerCase()}`).join(' ; ');
    setReclaming({
      velo_id: selected.id,
      station_id: currentStation,
      type: failing[0]?.type || '',
      gravite: 'Moyenne',
      texte: [constats, observations.trim()].filter(Boolean).join('. '),
    });
  };

  const columns = [
    { key: 'numero_serie', header: 'Vélo', className: 'whitespace-nowrap font-semibold text-ink' },
    { key: 'type', header: 'Type · Couleur', render: (v) => `${typesById[v.type_velo_id]?.nom || '—'} · ${v.couleur}` },
    { key: 'at', header: 'Contrôlé à', render: (v) => (controls[v.id] ? formatTime(controls[v.id]) : '—') },
    { key: 'etat', header: 'État constaté', render: (v) => <StatusPill tone={etatOf(v).tone}>{etatOf(v).label}</StatusPill> },
    { key: 'action', header: 'Action', render: (v) => <IconButton icon={Eye} label="Contrôler" onClick={() => setSelectedId(v.id)} /> },
  ];

  const station = sortedStations.find((s) => s.id === currentStation);

  return (
    <>
      <PageHeader
        title="Contrôle journalier"
        subtitle="Vérifiez chaque jour l’état des vélos d’une station et déclenchez une réclamation si besoin."
        actions={
          <Select
            aria-label="Station contrôlée"
            value={currentStation}
            onChange={(e) => {
              setStationId(e.target.value);
              setSelectedId(null);
            }}
            className="!h-11 !bg-white sm:!w-[260px]"
          >
            {sortedStations.map((s) => (
              <option key={s.id} value={s.id}>
                {codes[s.id]} · {s.nom}
              </option>
            ))}
          </Select>
        }
      />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:items-start">
        <DataTable
          columns={columns}
          rows={atStation}
          loading={loading}
          minWidth={540}
          onRowClick={(v) => setSelectedId(v.id)}
          selectedKey={selected?.id}
          empty={{ title: 'Aucun vélo à cette station' }}
        />

        {!loading && (
          <Card className="p-6">
            {!selected ? (
              <EmptyState icon={ClipboardCheck} title="Aucun vélo à contrôler" />
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-ink">
                      {selected.numero_serie} · {typesById[selected.type_velo_id]?.nom || 'Vélo'} · {selected.couleur}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      {codes[currentStation]} · {station?.nom}
                    </p>
                  </div>
                  <StatusPill tone={etatOf(selected).tone}>{etatOf(selected).label}</StatusPill>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
                  {CHECKS.map((c) => (
                    <Field key={c.key} label={c.label}>
                      <Select value={checks[c.key]} onChange={(e) => setChecks((x) => ({ ...x, [c.key]: e.target.value }))}>
                        {c.options.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  ))}
                </div>
                <Field label="Observations" className="mt-4">
                  <Textarea value={observations} onChange={(e) => setObservations(e.target.value)} placeholder="Ex. : le feu avant ne s’allume plus." />
                </Field>

                {blockedVeloIds.has(selected.id) ? (
                  <Notice tone="info" className="mt-5">
                    Une réclamation est déjà en cours pour ce vélo.
                  </Notice>
                ) : (
                  <div className="mt-5 flex flex-wrap justify-end gap-3">
                    <Button variant="secondary" icon={Check} disabled={!allGood} onClick={validate}>
                      Bon état · Valider
                    </Button>
                    <Button variant="success" icon={AlertTriangle} disabled={allGood && !observations.trim()} onClick={openReclamation}>
                      Déclencher une réclamation
                    </Button>
                  </div>
                )}
                <p className="mt-4 text-xs text-ink-muted">Les validations du jour sont enregistrées sur cet appareil.</p>
              </>
            )}
          </Card>
        )}
      </div>

      <ReclamationModal
        open={!!reclaming}
        onClose={() => setReclaming(null)}
        technicienId={me?.id}
        velos={velos}
        stations={sortedStations}
        reclamations={reclamations}
        reparations={reparations}
        preset={reclaming}
        onSaved={() => {
          setReclaming(null);
          reload({ silent: true });
        }}
      />
    </>
  );
};
