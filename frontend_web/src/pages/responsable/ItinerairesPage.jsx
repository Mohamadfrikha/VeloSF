import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Plus, Printer, Route, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable, RowActions } from '../../components/ui/DataTable';
import { Card, EmptyState, Notice, PageHeader } from '../../components/ui/Display';
import { Field, Input, Textarea } from '../../components/ui/Form';
import { ConfirmDialog, Modal, ModalActions } from '../../components/ui/Modal';
import { SfaxMap } from '../../components/ui/SfaxMap';
import { sortEtapes, StopsList } from '../../components/missions/Stops';
import { byId, useAction, useData } from '../../hooks/useData';
import { camionsApi, itinerairesApi, missionsApi, stationsApi, utilisateursApi } from '../../services/resources';
import { stationCodes } from '../../utils/stations';
import { formatDate, fromDateInput, shortCode, toDateInput } from '../../utils/formatters';

const ItineraireModal = ({ open, onClose, itineraire, onSaved }) => {
  const [form, setForm] = useState({ nom: '', description: '', date_prevue: '' });
  const { loading, error, run, reset } = useAction();

  useEffect(() => {
    if (!open) return;
    reset();
    setForm(
      itineraire
        ? { nom: itineraire.nom, description: itineraire.description || '', date_prevue: toDateInput(itineraire.date_prevue) }
        : { nom: '', description: '', date_prevue: toDateInput(new Date()) }
    );
  }, [open, itineraire, reset]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const saved = await run(async () => {
      const payload = { nom: form.nom.trim(), description: form.description.trim() || null, date_prevue: fromDateInput(form.date_prevue) };
      if (itineraire) return itinerairesApi.update(itineraire.id, payload);
      const me = await utilisateursApi.me();
      return itinerairesApi.create({ ...payload, responsable_id: me.id });
    });
    if (saved) onSaved(saved);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={itineraire ? 'Modifier l’itinéraire' : 'Nouvel itinéraire'}
      description="Circuit de répartition des vélos préparé à partir des mouvements de location. Les arrêts sont définis dans les ordres de mission."
    >
      <form id="itineraire-form" onSubmit={submit} className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="Nom" required>
          <Input required minLength={2} value={form.nom} onChange={set('nom')} placeholder="Ex. : Rééquilibrage Université → Port" />
        </Field>
        <Field label="Date prévue" required>
          <Input required type="date" value={form.date_prevue} onChange={set('date_prevue')} />
        </Field>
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
  const etapes = sortEtapes(latest?.etapes);

  const columns = [
    { key: 'code', header: 'Code', className: 'whitespace-nowrap font-semibold text-ink', render: (i) => shortCode('IT', i.id) },
    { key: 'nom', header: 'Itinéraire' },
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
              {latest && camionsById[latest.camion_id] ? ` · Camion ${camionsById[latest.camion_id].immatriculation}` : ''} · {etapes.length} arrêt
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
                Les arrêts sont ajoutés lors de la création d’un ordre de mission sur cet itinéraire.
              </EmptyState>
            )}
          </Card>
        )}
      </div>

      <ItineraireModal
        open={!!modal}
        itineraire={modal?.itineraire}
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
