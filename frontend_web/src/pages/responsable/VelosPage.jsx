import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable, RowActions } from '../../components/ui/DataTable';
import { Dot, InfoTile, Notice, PageHeader, statusPill } from '../../components/ui/Display';
import { Field, Input, Select } from '../../components/ui/Form';
import { ConfirmDialog, Modal, ModalActions } from '../../components/ui/Modal';
import { FournisseurModal, TypeVeloModal } from '../../components/forms/EntityModals';
import { byId, useAction, useData } from '../../hooks/useData';
import { fournisseursApi, stationsApi, typesVeloApi, velosApi } from '../../services/resources';
import { COULEURS_VELO, couleurHex, VELO_STATUTS } from '../../utils/constants';
import { formatDate, fromDateInput, toDateInput } from '../../utils/formatters';
import { computeStationStats } from '../../utils/stations';

const AddButton = ({ label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-ink hover:bg-brand-hover focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/30"
  >
    <Plus className="h-5 w-5" />
  </button>
);

const emptyForm = () => ({
  numero_serie: '',
  couleur: '',
  type_velo_id: '',
  fournisseur_id: '',
  station_id: '',
  date_acquisition: toDateInput(new Date()),
  statut: 'DISPONIBLE',
});

const VeloModal = ({ open, onClose, velo, refs, onSaved, onQuickAdd }) => {
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [capacityError, setCapacityError] = useState('');
  const { loading, error, run, reset } = useAction();

  useEffect(() => {
    if (!open) return;
    reset();
    setCapacityError('');
    setForm(
      velo
        ? {
            ...emptyForm(),
            numero_serie: velo.numero_serie,
            couleur: velo.couleur,
            type_velo_id: velo.type_velo_id,
            fournisseur_id: velo.fournisseur_id || '',
            station_id: velo.station_id || '',
            date_acquisition: toDateInput(velo.date_acquisition),
            statut: velo.statut,
          }
        : emptyForm()
    );
  }, [open, velo, reset]);

  // Sélection automatique d'un type / fournisseur créé depuis le bouton « + »
  useEffect(() => {
    if (refs.created?.kind && open) setForm((f) => ({ ...f, [refs.created.kind]: refs.created.id }));
  }, [refs.created, open]);

  const stationStats = useMemo(
    () => computeStationStats(refs.stations, refs.velos),
    [refs.stations, refs.velos]
  );

  const stationOccupancy = (station) => {
    const docked = stationStats[station.id]?.docked || 0;
    const selfCounted =
      velo && velo.station_id === station.id && velo.statut !== 'RETIRE' && velo.statut !== 'LOUE' ? 1 : 0;
    const occupied = Math.max(0, docked - selfCounted);
    return {
      occupied,
      capacite: station.capacite,
      free: Math.max(0, station.capacite - occupied),
      isFull: occupied >= station.capacite,
    };
  };

  const selectedStation = refs.stations.find((s) => s.id === form.station_id) || null;
  const selectedOcc = selectedStation ? stationOccupancy(selectedStation) : null;
  const targetOccupiesDock = !velo || (form.statut !== 'RETIRE' && form.statut !== 'LOUE');

  const set = (k) => (e) => {
    if (k === 'station_id' || k === 'statut') setCapacityError('');
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (selectedStation && targetOccupiesDock && selectedOcc?.isFull) {
      setCapacityError(
        `Capacité de la station « ${selectedStation.nom} » atteinte (${selectedOcc.occupied}/${selectedOcc.capacite} places occupées).`
      );
      return;
    }
    setCapacityError('');

    const base = {
      numero_serie: form.numero_serie.trim(),
      couleur: form.couleur,
      type_velo_id: form.type_velo_id,
      fournisseur_id: form.fournisseur_id || null,
      station_id: form.station_id || null,
      date_acquisition: fromDateInput(form.date_acquisition) || new Date().toISOString(),
    };
    const done = await run(() =>
      velo
        ? velosApi.update(velo.id, { ...base, statut: form.statut })
        : velosApi.create({ ...base, statut: 'DISPONIBLE' })
    );
    if (done) onSaved();
  };

  const loue = velo?.statut === 'LOUE';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={velo ? 'Modifier le vélo' : 'Ajouter un vélo'}
      description={velo ? `Informations du vélo ${velo.numero_serie}.` : 'Remplissez les informations ci-dessous pour ajouter un nouveau vélo à la flotte.'}
    >
      <form id="velo-form" onSubmit={submit} className="space-y-4">
        {(error || capacityError) && <Notice tone="error">{error || capacityError}</Notice>}
        <Field label="Numéro de série" required>
          <Input required minLength={3} value={form.numero_serie} onChange={set('numero_serie')} placeholder="Ex. : SN123456" />
        </Field>
        <Field label="Couleur" required>
          <Select required value={form.couleur} onChange={set('couleur')}>
            <option value="" disabled>
              Sélectionner une couleur
            </option>
            {COULEURS_VELO.map((c) => (
              <option key={c.value} value={c.value}>
                {c.value}
              </option>
            ))}
            {form.couleur && !COULEURS_VELO.some((c) => c.value === form.couleur) && <option value={form.couleur}>{form.couleur}</option>}
          </Select>
        </Field>
        <Field label="Type" required>
          <div className="flex gap-2">
            <Select required value={form.type_velo_id} onChange={set('type_velo_id')}>
              <option value="" disabled>
                Sélectionner un type
              </option>
              {refs.types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nom}
                </option>
              ))}
            </Select>
            <AddButton label="Nouveau type" onClick={() => onQuickAdd('type')} />
          </div>
        </Field>
        <Field label="Fournisseur" required>
          <div className="flex gap-2">
            <Select required value={form.fournisseur_id} onChange={set('fournisseur_id')}>
              <option value="" disabled>
                Sélectionner un fournisseur
              </option>
              {refs.fournisseurs.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nom}
                </option>
              ))}
            </Select>
            <AddButton label="Nouveau fournisseur" onClick={() => onQuickAdd('fournisseur')} />
          </div>
        </Field>
        <Field
          label="Station d’affectation"
          hint={
            selectedStation && targetOccupiesDock
              ? `Capacité : ${selectedOcc.occupied}/${selectedOcc.capacite} vélos · ${selectedOcc.free} place${selectedOcc.free > 1 ? 's' : ''} libre${selectedOcc.free > 1 ? 's' : ''}`
              : undefined
          }
        >
          <div className="flex gap-2">
            <Select value={form.station_id} onChange={set('station_id')} disabled={loue}>
              <option value="">Sélectionner une station</option>
              {refs.stations.map((s) => {
                const occ = stationOccupancy(s);
                const disabled = targetOccupiesDock && occ.isFull;
                return (
                  <option key={s.id} value={s.id} disabled={disabled}>
                    {s.nom} ({occ.occupied}/{occ.capacite}
                    {occ.isFull ? ' — Complète' : ''})
                  </option>
                );
              })}
            </Select>
            <AddButton label="Nouvelle station" onClick={() => navigate('/responsable/stations?nouveau=1')} />
          </div>
        </Field>
        <div className={velo ? 'grid gap-4 sm:grid-cols-2' : ''}>
          <Field label="Date d’acquisition">
            <Input type="date" value={form.date_acquisition} onChange={set('date_acquisition')} />
          </Field>
          {velo && (
            <Field label="État" hint={loue ? 'Vélo en cours de location.' : undefined}>
              <Select value={form.statut} onChange={set('statut')} disabled={loue}>
                {Object.entries(VELO_STATUTS)
                  .filter(([k]) => k !== 'LOUE' || loue)
                  .map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
              </Select>
            </Field>
          )}
        </div>
        <ModalActions onCancel={onClose} form="velo-form" loading={loading} submitLabel={velo ? 'Enregistrer' : 'Ajouter le vélo'} />
      </form>
    </Modal>
  );
};

export const VelosPage = () => {
  const { data, loading, error, reload } = useData(() =>
    Promise.all([velosApi.list(), typesVeloApi.list(), fournisseursApi.list(), stationsApi.list()])
  );
  const [velos = [], types = [], fournisseurs = [], stations = []] = data || [];
  const [modal, setModal] = useState(null); // { velo } | { velo: null }
  const [viewing, setViewing] = useState(null);
  const [retiring, setRetiring] = useState(null);
  const [quickAdd, setQuickAdd] = useState(null);
  const [created, setCreated] = useState(null);
  const retire = useAction();

  const maps = useMemo(
    () => ({ types: byId(types), fournisseurs: byId(fournisseurs), stations: byId(stations) }),
    [types, fournisseurs, stations]
  );

  const columns = [
    { key: 'numero_serie', header: 'N° série', filterable: true, className: 'whitespace-nowrap font-semibold text-ink' },
    { key: 'type', header: 'Type', filterable: true, filterValue: (v) => maps.types[v.type_velo_id]?.nom, render: (v) => maps.types[v.type_velo_id]?.nom || '—' },
    {
      key: 'couleur',
      header: 'Couleur',
      filterable: true,
      render: (v) => (
        <span className="inline-flex items-center gap-2">
          <Dot color={couleurHex(v.couleur)} />
          {v.couleur}
        </span>
      ),
    },
    { key: 'fournisseur', header: 'Fournisseur', filterable: true, filterValue: (v) => maps.fournisseurs[v.fournisseur_id]?.nom, render: (v) => maps.fournisseurs[v.fournisseur_id]?.nom || '—' },
    { key: 'station', header: 'Station', filterable: true, filterValue: (v) => maps.stations[v.station_id]?.nom, render: (v) => maps.stations[v.station_id]?.nom || '—' },
    { key: 'statut', header: 'État', filterable: true, filterValue: (v) => VELO_STATUTS[v.statut]?.label, render: (v) => statusPill(VELO_STATUTS, v.statut) },
    {
      key: 'actions',
      header: 'Actions',
      render: (v) => (
        <RowActions>
          <IconButton icon={Pencil} label="Modifier" onClick={() => setModal({ velo: v })} />
          <IconButton icon={Eye} label="Voir" onClick={() => setViewing(v)} />
          <IconButton
            icon={Trash2}
            label="Retirer du parc"
            tone="danger"
            disabled={v.statut === 'RETIRE' || v.statut === 'LOUE'}
            onClick={() => {
              retire.reset();
              setRetiring(v);
            }}
          />
        </RowActions>
      ),
    },
  ];

  const sorted = useMemo(() => [...velos].sort((a, b) => a.numero_serie.localeCompare(b.numero_serie)), [velos]);

  return (
    <>
      <PageHeader
        title="Gestion vélo"
        actions={
          <Button icon={Plus} onClick={() => setModal({ velo: null })}>
            Ajouter
          </Button>
        }
      />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}
      <DataTable
        columns={columns}
        rows={sorted}
        loading={loading}
        minWidth={980}
        empty={{ title: 'Aucun vélo dans le parc', text: 'Ajoutez le premier vélo avec le bouton « Ajouter ».' }}
      />

      <VeloModal
        open={!!modal}
        velo={modal?.velo}
        onClose={() => setModal(null)}
        refs={{ types, fournisseurs, stations, velos, created }}
        onQuickAdd={setQuickAdd}
        onSaved={() => {
          setModal(null);
          reload({ silent: true });
        }}
      />

      <TypeVeloModal
        open={quickAdd === 'type'}
        onClose={() => setQuickAdd(null)}
        onSaved={async (t) => {
          setQuickAdd(null);
          await reload({ silent: true });
          setCreated({ kind: 'type_velo_id', id: t.id });
        }}
      />
      <FournisseurModal
        open={quickAdd === 'fournisseur'}
        onClose={() => setQuickAdd(null)}
        onSaved={async (f) => {
          setQuickAdd(null);
          await reload({ silent: true });
          setCreated({ kind: 'fournisseur_id', id: f.id });
        }}
      />

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.numero_serie} description="Fiche du vélo">
        {viewing && (
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoTile label="Type">{maps.types[viewing.type_velo_id]?.nom || '—'}</InfoTile>
            <InfoTile label="Couleur">{viewing.couleur}</InfoTile>
            <InfoTile label="Fournisseur">{maps.fournisseurs[viewing.fournisseur_id]?.nom || '—'}</InfoTile>
            <InfoTile label="Station">{maps.stations[viewing.station_id]?.nom || '—'}</InfoTile>
            <InfoTile label="Acquis le">{formatDate(viewing.date_acquisition)}</InfoTile>
            <InfoTile label="État">{VELO_STATUTS[viewing.statut]?.label || viewing.statut}</InfoTile>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!retiring}
        onClose={() => setRetiring(null)}
        title="Retirer ce vélo du parc ?"
        subtitle="Le vélo ne sera plus proposé à la location."
        confirmLabel="Confirmer le retrait"
        loading={retire.loading}
        error={retire.error}
        onConfirm={async () => {
          const ok = await retire.run(() => velosApi.update(retiring.id, { statut: 'RETIRE', station_id: null }));
          if (ok) {
            setRetiring(null);
            reload({ silent: true });
          }
        }}
      >
        Vous allez retirer le vélo <strong>{retiring?.numero_serie}</strong> du parc.
        <span className="mt-1 block text-[13px] text-ink-muted">Son historique est conservé et son état passe à « Réformé ».</span>
      </ConfirmDialog>
    </>
  );
};
