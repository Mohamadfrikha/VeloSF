import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Eye, Pencil, Plus, Printer, Route, Trash2, X } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable, RowActions } from '../../components/ui/DataTable';
import { Card, EmptyState, Notice, PageHeader } from '../../components/ui/Display';
import { Field, Input, Select, Textarea } from '../../components/ui/Form';
import { ConfirmDialog, Modal, ModalActions } from '../../components/ui/Modal';
import { SfaxMap } from '../../components/ui/SfaxMap';
import { sortEtapes, StopsList } from '../../components/missions/Stops';
import { byId, useAction, useData } from '../../hooks/useData';
import { camionsApi, itinerairesApi, missionsApi, stationsApi, utilisateursApi } from '../../services/resources';
import { ETAPE_TYPES } from '../../utils/constants';
import { stationCodes } from '../../utils/stations';
import { formatDate, fromDateInput, shortCode, toDateInput } from '../../utils/formatters';

const newEtape = (initial = {}) => ({
  key: Math.random().toString(36).slice(2),
  station_id: initial.station_id || '',
  type_etape: initial.type_etape || 'COLLECTE',
  nombre_velos: initial.nombre_velos != null ? String(initial.nombre_velos) : '1',
});

const ItineraireModal = ({ open, onClose, itineraire, refs, onSaved }) => {
  const [form, setForm] = useState({ nom: '', description: '', date_prevue: '', camion_id: '' });
  const [etapes, setEtapes] = useState([]);
  const { loading, error, run, reset } = useAction();

  useEffect(() => {
    if (!open) return;
    reset();
    setForm(
      itineraire
        ? {
            nom: itineraire.nom,
            description: itineraire.description || '',
            date_prevue: toDateInput(itineraire.date_prevue),
            camion_id: itineraire.camion_id || '',
          }
        : { nom: '', description: '', date_prevue: toDateInput(new Date()), camion_id: '' }
    );
    const existing = sortEtapes(itineraire?.etapes);
    setEtapes(existing.length ? existing.map((e) => newEtape(e)) : [newEtape()]);
  }, [open, itineraire, reset]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setEtape = (key, field) => (e) =>
    setEtapes((list) => list.map((x) => (x.key === key ? { ...x, [field]: e.target.value } : x)));

  const moveEtape = (index, delta) =>
    setEtapes((list) => {
      const target = index + delta;
      if (target < 0 || target >= list.length) return list;
      const copy = [...list];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });

  const submit = async (e) => {
    e.preventDefault();
    const validEtapes = etapes
      .filter((x) => x.station_id)
      .map((x, idx) => ({
        ordre: idx + 1,
        station_id: x.station_id,
        type_etape: x.type_etape || 'COLLECTE',
        nombre_velos: Math.max(0, Number(x.nombre_velos) || 0),
      }));

    const saved = await run(async () => {
      const payload = {
        nom: form.nom.trim(),
        description: form.description.trim() || null,
        date_prevue: fromDateInput(form.date_prevue),
        camion_id: form.camion_id || null,
        etapes: validEtapes,
      };
      if (itineraire) return itinerairesApi.update(itineraire.id, payload);
      const me = await utilisateursApi.me();
      return itinerairesApi.create({ ...payload, responsable_id: me.id });
    });
    if (saved) onSaved(saved);
  };

  const previewMarkers = etapes
    .filter((x) => x.station_id && refs.stationsById[x.station_id])
    .map((x, i) => {
      const s = refs.stationsById[x.station_id];
      return { id: `${x.key}-${i}`, lat: s.latitude, lon: s.longitude, number: i + 1, label: s.nom };
    });

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={itineraire ? 'Modifier l’itinéraire' : 'Nouvel itinéraire'}
      description="Sélectionnez le camion et ordonnez les stations à desservir pour construire l’itinéraire."
    >
      <form id="itineraire-form" onSubmit={submit} className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="Nom" required>
          <Input required minLength={2} value={form.nom} onChange={set('nom')} placeholder="Ex. : Rééquilibrage Université → Port" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date prévue" required>
            <Input required type="date" value={form.date_prevue} onChange={set('date_prevue')} />
          </Field>
          <Field label="Camion" required>
            <Select required value={form.camion_id} onChange={set('camion_id')}>
              <option value="" disabled>
                Sélectionner un camion
              </option>
              {refs.camions.map((c) => (
                <option key={c.id} value={c.id} disabled={!c.est_disponible && c.id !== itineraire?.camion_id}>
                  {c.immatriculation} · {c.capacite} vélos{c.est_disponible ? '' : ' (indisponible)'}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink">Stations ordonnées</p>
          <div className="space-y-2">
            {etapes.map((x, i) => (
              <div
                key={x.key}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-2 rounded-xl border border-line p-2 sm:grid-cols-[28px_minmax(0,1.5fr)_minmax(0,1fr)_82px_auto]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
                  {i + 1}
                </span>
                <Select
                  aria-label={`Station ${i + 1}`}
                  value={x.station_id}
                  onChange={setEtape(x.key, 'station_id')}
                  className="col-span-2 sm:col-span-1"
                >
                  <option value="">Station…</option>
                  {refs.stations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {refs.codes[s.id]} · {s.nom}
                    </option>
                  ))}
                </Select>
                <Select aria-label="Action" value={x.type_etape} onChange={setEtape(x.key, 'type_etape')}>
                  {Object.entries(ETAPE_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
                <Input
                  aria-label="Nombre de vélos"
                  type="number"
                  min={0}
                  value={x.nombre_velos}
                  onChange={setEtape(x.key, 'nombre_velos')}
                />
                <div className="flex items-center gap-1">
                  <IconButton
                    icon={ArrowUp}
                    label="Monter"
                    disabled={i === 0}
                    onClick={() => moveEtape(i, -1)}
                  />
                  <IconButton
                    icon={ArrowDown}
                    label="Descendre"
                    disabled={i === etapes.length - 1}
                    onClick={() => moveEtape(i, 1)}
                  />
                  <IconButton
                    icon={X}
                    label="Retirer la station"
                    onClick={() => setEtapes((list) => list.filter((y) => y.key !== x.key))}
                  />
                </div>
              </div>
            ))}
          </div>
          <Button variant="ghost" size="sm" icon={Plus} className="mt-2" onClick={() => setEtapes((l) => [...l, newEtape()])}>
            Ajouter une station
          </Button>
        </div>

        {previewMarkers.length > 0 && (
          <SfaxMap className="rounded-xl" aspect={2.6} path markers={previewMarkers} />
        )}

        <Field label="Description">
          <Textarea maxLength={500} value={form.description} onChange={set('description')} placeholder="Objectif du circuit, contraintes…" />
        </Field>
        <ModalActions onCancel={onClose} form="itineraire-form" loading={loading} submitLabel={itineraire ? 'Enregistrer' : 'Créer l’itinéraire'} />
      </form>
    </Modal>
  );
};

export const ItinerairesPage = () => {
  const [params, setParams] = useSearchParams();
  const { data, loading, error, reload } = useData(() =>
    Promise.all([itinerairesApi.list(), missionsApi.list(), stationsApi.list(), camionsApi.list()])
  );
  const [itineraires = [], missions = [], stations = [], camions = []] = data || [];
  const [selectedId, setSelectedId] = useState(null);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const del = useAction();

  useEffect(() => {
    if (params.get('nouveau') === '1') {
      setModal({ itineraire: null });
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const stationsById = useMemo(() => byId(stations), [stations]);
  const camionsById = useMemo(() => byId(camions), [camions]);
  const codes = useMemo(() => stationCodes(stations), [stations]);
  const rows = useMemo(() => [...itineraires].sort((a, b) => new Date(b.date_prevue) - new Date(a.date_prevue)), [itineraires]);
  const missionsOf = (id) =>
    missions.filter((m) => m.itineraire_id === id).sort((a, b) => new Date(b.date_creation) - new Date(a.date_creation));

  const selected = rows.find((i) => i.id === selectedId) || rows[0];
  const latest = selected ? missionsOf(selected.id)[0] : null;
  const selectedCamionId = selected?.camion_id || latest?.camion_id;
  const etapes = sortEtapes(selected?.etapes?.length ? selected.etapes : latest?.etapes);

  const columns = [
    { key: 'code', header: 'Code', className: 'whitespace-nowrap font-semibold text-ink', render: (i) => shortCode('IT', i.id) },
    { key: 'nom', header: 'Itinéraire' },
    {
      key: 'camion',
      header: 'Camion',
      render: (i) => {
        const cid = i.camion_id || missionsOf(i.id)[0]?.camion_id;
        return camionsById[cid]?.immatriculation || '—';
      },
    },
    {
      key: 'arrets',
      header: 'Stations',
      render: (i) => i.etapes?.length || missionsOf(i.id)[0]?.etapes?.length || 0,
    },
    { key: 'date', header: 'Date prévue', render: (i) => formatDate(i.date_prevue) },
    { key: 'ordres', header: 'Ordres', render: (i) => missionsOf(i.id).length },
    {
      key: 'actions',
      header: 'Actions',
      render: (i) => (
        <RowActions>
          <IconButton icon={Pencil} label="Modifier" onClick={() => setModal({ itineraire: i })} />
          <IconButton icon={Eye} label="Voir le détail" onClick={() => setSelectedId(i.id)} />
          <IconButton
            icon={Trash2}
            label="Supprimer"
            tone="danger"
            onClick={() => {
              del.reset();
              setDeleting(i);
            }}
          />
        </RowActions>
      ),
    },
  ];

  return (
    <>
      <div className="no-print">
        <PageHeader
          title="Itinéraires"
          subtitle="Préparez les circuits de répartition des vélos à partir des mouvements de location."
          actions={
            <>
              <Button variant="secondary" icon={Printer} onClick={() => window.print()} disabled={!selected}>
                Éditer l’itinéraire (PDF)
              </Button>
              <Button icon={Plus} onClick={() => setModal({ itineraire: null })}>
                Nouvel itinéraire
              </Button>
            </>
          }
        />
        {error && <Notice tone="error" className="mb-4">{error}</Notice>}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:items-start">
        <DataTable
          className="no-print"
          columns={columns}
          rows={rows}
          loading={loading}
          minWidth={560}
          onRowClick={(i) => setSelectedId(i.id)}
          selectedKey={selected?.id}
          empty={{ title: 'Aucun itinéraire', text: 'Créez un itinéraire depuis les mouvements de location.' }}
        />

        {selected && (
          <Card className="p-6">
            <h2 className="text-lg font-bold text-ink">{selected.nom}</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {shortCode('IT', selected.id)}
              {selectedCamionId && camionsById[selectedCamionId] ? ` · Camion ${camionsById[selectedCamionId].immatriculation}` : ''} · {etapes.length} arrêt
              {etapes.length > 1 ? 's' : ''} · {formatDate(selected.date_prevue)}
            </p>
            {selected.description && <p className="mt-3 text-sm text-ink">{selected.description}</p>}

            {etapes.length ? (
              <>
                <SfaxMap
                  className="mt-5 rounded-2xl"
                  aspect={1.9}
                  path
                  markers={etapes
                    .map((e, i) => ({ e, i, s: stationsById[e.station_id] }))
                    .filter(({ s }) => s)
                    .map(({ e, i, s }) => ({ id: e.id, lat: s.latitude, lon: s.longitude, number: i + 1, label: s.nom }))}
                />
                <div className="mt-4">
                  <StopsList etapes={etapes} stationsById={stationsById} codes={codes} />
                </div>
              </>
            ) : (
              <EmptyState icon={Route} title="Aucun arrêt défini">
                Modifiez cet itinéraire pour sélectionner les stations ordonnées à desservir.
              </EmptyState>
            )}
          </Card>
        )}
      </div>

      <ItineraireModal
        open={!!modal}
        itineraire={modal?.itineraire}
        refs={{ camions, stations, stationsById, codes }}
        onClose={() => setModal(null)}
        onSaved={(it) => {
          setModal(null);
          setSelectedId(it.id);
          reload({ silent: true });
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Supprimer cet itinéraire ?"
        subtitle="Cette action est définitive."
        confirmLabel="Supprimer"
        loading={del.loading}
        error={del.error}
        onConfirm={async () => {
          const ok = await del.run(() => itinerairesApi.remove(deleting.id));
          if (ok) {
            setDeleting(null);
            reload({ silent: true });
          }
        }}
      >
        L’itinéraire <strong>{deleting?.nom}</strong> sera supprimé. Un itinéraire utilisé par un ordre de mission ne peut pas être supprimé.
      </ConfirmDialog>
    </>
  );
};
