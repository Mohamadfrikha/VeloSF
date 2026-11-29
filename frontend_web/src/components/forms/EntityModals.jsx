import React, { useEffect, useState } from 'react';
import { Modal, ModalActions } from '../ui/Modal';
import { Field, Input, Textarea } from '../ui/Form';
import { Notice } from '../ui/Display';
import { SfaxMap } from '../ui/SfaxMap';
import { useAction } from '../../hooks/useData';
import { fournisseursApi, stationsApi, typesVeloApi } from '../../services/resources';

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
const EMPTY_STATION = { nom: '', adresse: '', latitude: '34.7406', longitude: '10.7603', capacite: '12', est_active: true };

export const StationModal = ({ open, onClose, station, onSaved }) => {
  const [form, setForm] = useState(EMPTY_STATION);
  const { loading, error, run, reset } = useAction();

  useEffect(() => {
    if (!open) return;
    reset();
    setForm(
      station
        ? {
            nom: station.nom,
            adresse: station.adresse,
            latitude: String(station.latitude),
            longitude: String(station.longitude),
            capacite: String(station.capacite),
            est_active: station.est_active,
          }
        : EMPTY_STATION
    );
  }, [open, station, reset]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const lat = Number(form.latitude);
  const lon = Number(form.longitude);
  const validCoords = Number.isFinite(lat) && Number.isFinite(lon) && form.latitude !== '' && form.longitude !== '';

  const submit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const payload = {
      nom: form.nom.trim(),
      adresse: form.adresse.trim(),
      latitude: lat,
      longitude: lon,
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
      description="Emplacement et capacité d’accueil de la station."
    >
      <form id="station-form" onSubmit={submit} className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Latitude" required>
            <Input required type="number" step="any" min={-90} max={90} value={form.latitude} onChange={set('latitude')} />
          </Field>
          <Field label="Longitude" required>
            <Input required type="number" step="any" min={-180} max={180} value={form.longitude} onChange={set('longitude')} />
          </Field>
        </div>
        {validCoords && (
          <SfaxMap className="rounded-xl" aspect={3} markers={[{ id: 'preview', lat, lon, tone: 'green', label: form.nom || 'Station' }]} />
        )}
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
