import React, { useEffect, useState } from 'react';
import { Modal, ModalActions } from '../ui/Modal';
import { Field, Input, Textarea } from '../ui/Form';
import { Notice } from '../ui/Display';
import { MapPicker } from '../ui/MapPicker';
import { useAction } from '../../hooks/useData';
import { camionsApi, fournisseursApi, stationsApi, typesVeloApi } from '../../services/resources';

/* --------------------------------- Fournisseur -------------------------------- */
const EMPTY_FOURNISSEUR = { nom: '', email: '', telephone: '', adresse: '' };

export const FournisseurModal = ({ open, onClose, fournisseur, onSaved }) => {
  const [form, setForm] = useState(EMPTY_FOURNISSEUR);
  const { loading, error, run, reset } = useAction();

  useEffect(() => {
    if (!open) return;
    reset();
    setForm(fournisseur ? { ...EMPTY_FOURNISSEUR, ...fournisseur } : EMPTY_FOURNISSEUR);
  }, [open, fournisseur, reset]);

  const set = (k, clean = (v) => v) => (e) => setForm((f) => ({ ...f, [k]: clean(e.target.value) }));

  const submit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const payload = {
      nom: form.nom.trim(),
      email: form.email.trim(),
      telephone: form.telephone,
      adresse: form.adresse.trim(),
    };
    const saved = await run(() =>
      fournisseur ? fournisseursApi.update(fournisseur.id, payload) : fournisseursApi.create(payload)
    );
    if (saved) onSaved(saved);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={fournisseur ? 'Modifier le fournisseur' : 'Ajouter un fournisseur'}
      description="Coordonnées du fournisseur de vélos ou de pièces."
    >
      <form id="fournisseur-form" onSubmit={submit} className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="Raison sociale" required>
          <Input required value={form.nom} onChange={set('nom')} placeholder="Ex. : CycloTunisie" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" required>
            <Input required type="email" value={form.email} onChange={set('email')} placeholder="contact@exemple.tn" />
          </Field>
          <Field label="Téléphone" required hint="8 chiffres">
            <Input
              required
              inputMode="numeric"
              pattern="[0-9]{8}"
              maxLength={8}
              value={form.telephone}
              onChange={set('telephone', (v) => v.replace(/\D/g, ''))}
              placeholder="74221033"
            />
          </Field>
        </div>
        <Field label="Adresse" required>
          <Input required value={form.adresse} onChange={set('adresse')} placeholder="Rue, ville" />
        </Field>
        <ModalActions onCancel={onClose} form="fournisseur-form" loading={loading} submitLabel={fournisseur ? 'Enregistrer' : 'Ajouter le fournisseur'} />
      </form>
    </Modal>
  );
};

/* -------------------------------- Type de vélo -------------------------------- */
export const TypeVeloModal = ({ open, onClose, onSaved }) => {
  const [nom, setNom] = useState('');
  const [description, setDescription] = useState('');
  const { loading, error, run, reset } = useAction();

  useEffect(() => {
    if (!open) return;
    reset();
    setNom('');
    setDescription('');
  }, [open, reset]);

  const submit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const saved = await run(() => typesVeloApi.create({ nom: nom.trim(), description: description.trim() || null }));
    if (saved) onSaved(saved);
  };

  return (
    <Modal open={open} onClose={onClose} title="Nouveau type de vélo" size="sm">
      <form id="type-form" onSubmit={submit} className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="Nom" required>
          <Input required value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. : VTT, Électrique…" />
        </Field>
        <Field label="Description">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[80px]" />
        </Field>
        <ModalActions onCancel={onClose} form="type-form" loading={loading} submitLabel="Ajouter le type" />
      </form>
    </Modal>
  );
};

/* ---------------------------------- Station ---------------------------------- */
const EMPTY_STATION = { nom: '', adresse: '', latitude: null, longitude: null, capacite: '12', est_active: true };

export const StationModal = ({ open, onClose, station, stations = [], onSaved }) => {
  const [form, setForm] = useState(EMPTY_STATION);
  const [mapError, setMapError] = useState('');
  const { loading, error, run, reset } = useAction();

  useEffect(() => {
    if (!open) return;
    reset();
    setMapError('');
    setForm(
      station
        ? {
            nom: station.nom,
            adresse: station.adresse,
            latitude: station.latitude,
            longitude: station.longitude,
            capacite: String(station.capacite),
            est_active: station.est_active,
          }
        : EMPTY_STATION
    );
  }, [open, station, reset]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const validCoords = Number.isFinite(form.latitude) && Number.isFinite(form.longitude);

  const submit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!validCoords) {
      setMapError('Veuillez cliquer sur la carte pour sélectionner la position de la station.');
      return;
    }
    setMapError('');
    const payload = {
      nom: form.nom.trim(),
      adresse: form.adresse.trim(),
      latitude: form.latitude,
      longitude: form.longitude,
      capacite: Number(form.capacite),
      est_active: form.est_active,
    };
    const saved = await run(() => (station ? stationsApi.update(station.id, payload) : stationsApi.create(payload)));
    if (saved) onSaved(saved);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={station ? 'Modifier la station' : 'Ajouter une station'}
      description="Renseignez les informations et choisissez l’emplacement directement sur la carte."
    >
      <form id="station-form" onSubmit={submit} className="space-y-4">
        {(error || mapError) && <Notice tone="error">{error || mapError}</Notice>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom" required>
            <Input required minLength={2} value={form.nom} onChange={set('nom')} placeholder="Ex. : Gare SNCFT" />
          </Field>
          <Field label="Capacité (bornes)" required>
            <Input required type="number" min={1} value={form.capacite} onChange={set('capacite')} />
          </Field>
        </div>
        <Field label="Adresse" required>
          <Input required minLength={5} value={form.adresse} onChange={set('adresse')} placeholder="Ex. : Rue de la Gare" />
        </Field>
        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink">
            Position sur la carte <span className="ml-0.5 text-warning">*</span>
          </p>
          {open && (
            <MapPicker
              lat={form.latitude}
              lon={form.longitude}
              stations={stations}
              currentId={station?.id}
              onChange={({ lat, lon }) => {
                setMapError('');
                setForm((f) => ({ ...f, latitude: lat, longitude: lon }));
              }}
            />
          )}
        </div>
        <label className="flex items-center gap-2.5 text-sm text-ink">
          <input
            type="checkbox"
            checked={form.est_active}
            onChange={(e) => setForm((f) => ({ ...f, est_active: e.target.checked }))}
            className="h-4 w-4 accent-[#2ecc71]"
          />
          Station active (proposée à la location)
        </label>
        <ModalActions onCancel={onClose} form="station-form" loading={loading} submitLabel={station ? 'Enregistrer' : 'Ajouter la station'} />
      </form>
    </Modal>
  );
};

/* ---------------------------------- Camion ----------------------------------- */
const EMPTY_CAMION = { immatriculation: '', capacite: '10', est_disponible: true, description: '' };

export const CamionModal = ({ open, onClose, camion, onSaved }) => {
  const [form, setForm] = useState(EMPTY_CAMION);
  const { loading, error, run, reset } = useAction();

  useEffect(() => {
    if (!open) return;
    reset();
    setForm(
      camion
        ? {
            immatriculation: camion.immatriculation,
            capacite: String(camion.capacite),
            est_disponible: camion.est_disponible,
            description: camion.description || '',
          }
        : EMPTY_CAMION
    );
  }, [open, camion, reset]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const payload = {
      immatriculation: form.immatriculation.trim(),
      capacite: Number(form.capacite),
      est_disponible: form.est_disponible,
      description: form.description.trim() || null,
    };
    const saved = await run(() => (camion ? camionsApi.update(camion.id, payload) : camionsApi.create(payload)));
    if (saved) onSaved(saved);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={camion ? 'Modifier le camion' : 'Ajouter un camion'}
      description="Caractéristiques et disponibilité du véhicule de transport."
    >
      <form id="camion-form" onSubmit={submit} className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Immatriculation" required hint="3 à 20 caractères">
            <Input
              required
              minLength={3}
              maxLength={20}
              value={form.immatriculation}
              onChange={set('immatriculation')}
              placeholder="Ex. : 214 TUN 4892"
            />
          </Field>
          <Field label="Capacité (vélos)" required>
            <Input required type="number" min={1} value={form.capacite} onChange={set('capacite')} placeholder="10" />
          </Field>
        </div>
        <Field label="Description">
          <Textarea
            maxLength={255}
            value={form.description}
            onChange={set('description')}
            className="min-h-[88px]"
            placeholder="Modèle du véhicule, équipements, remarques…"
          />
        </Field>
        <label className="flex items-center gap-2.5 text-sm text-ink">
          <input
            type="checkbox"
            checked={form.est_disponible}
            onChange={(e) => setForm((f) => ({ ...f, est_disponible: e.target.checked }))}
            className="h-4 w-4 accent-[#2ecc71]"
          />
          Camion disponible (peut être affecté à un ordre de mission)
        </label>
        <ModalActions onCancel={onClose} form="camion-form" loading={loading} submitLabel={camion ? 'Enregistrer' : 'Ajouter le camion'} />
      </form>
    </Modal>
  );
};
