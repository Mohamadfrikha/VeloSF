import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable, RowActions } from '../../components/ui/DataTable';
import { InfoTile, Notice, PageHeader, StatTile, StatusPill } from '../../components/ui/Display';
import { Field, Input } from '../../components/ui/Form';
import { ConfirmDialog, Modal, ModalActions } from '../../components/ui/Modal';
import { useAction, useData } from '../../hooks/useData';
import { techniciensApi } from '../../services/resources';
import { formatDate, formatPhone } from '../../utils/formatters';

const EMPTY_FORM = {
  nom_complet: '',
  email: '',
  telephone: '',
  cin: '',
  est_actif: true,
};

const TechnicienModal = ({ open, onClose, technicien, onSaved }) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const { loading, error, run, reset } = useAction();

  useEffect(() => {
    if (!open) return;
    reset();
    setForm(
      technicien
        ? {
            nom_complet: technicien.nom_complet || '',
            email: technicien.email || '',
            telephone: technicien.telephone || '',
            cin: technicien.cin || '',
            est_actif: technicien.est_actif ?? true,
          }
        : EMPTY_FORM
    );
  }, [open, technicien, reset]);

  const set = (k, clean = (v) => v) => (e) => setForm((f) => ({ ...f, [k]: clean(e.target.value) }));

  const submit = async (e) => {
    e.preventDefault();
    const base = {
      nom_complet: form.nom_complet.trim(),
      email: form.email.trim(),
      telephone: form.telephone || null,
      cin: form.cin || null,
    };
    const saved = await run(() =>
      technicien
        ? techniciensApi.update(technicien.id, { ...base, est_actif: form.est_actif })
        : techniciensApi.create(base)
    );
    if (saved) onSaved(saved, !technicien);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={technicien ? 'Modifier le technicien' : 'Ajouter un technicien'}
      description={
        technicien
          ? 'Mettez à jour les coordonnées ou le statut du technicien.'
          : 'Un mot de passe provisoire est généré automatiquement et envoyé par email au technicien.'
      }
    >
      <form id="technicien-form" onSubmit={submit} className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        {!technicien && (
          <Notice tone="info">
            Le technicien recevra un email contenant son login et son mot de passe provisoire. Il devra modifier son mot de passe dès sa première connexion.
          </Notice>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom complet" required>
            <Input required minLength={3} value={form.nom_complet} onChange={set('nom_complet')} placeholder="Ex. : Mohamed Ben Ali" />
          </Field>
          <Field label="Email" required>
            <Input required type="email" value={form.email} onChange={set('email')} placeholder="technicien@velosf.tn" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Téléphone" hint="8 chiffres">
            <Input
              inputMode="numeric"
              pattern="[0-9]{8}"
              maxLength={8}
              value={form.telephone}
              onChange={set('telephone', (v) => v.replace(/\D/g, ''))}
              placeholder="22111222"
            />
          </Field>
          <Field label="CIN" hint="8 chiffres">
            <Input
              inputMode="numeric"
              pattern="[0-9]{8}"
              maxLength={8}
              value={form.cin}
              onChange={set('cin', (v) => v.replace(/\D/g, ''))}
              placeholder="12345678"
            />
          </Field>
        </div>
        {technicien && (
          <label className="flex items-center gap-2.5 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.est_actif}
              onChange={(e) => setForm((f) => ({ ...f, est_actif: e.target.checked }))}
              className="h-4 w-4 accent-[#2ecc71]"
            />
            Compte actif
          </label>
        )}
        <ModalActions onCancel={onClose} form="technicien-form" loading={loading} submitLabel={technicien ? 'Enregistrer' : 'Ajouter le technicien'} />
      </form>
    </Modal>
  );
};

export const TechniciensPage = () => {
  const { data, loading, error, reload } = useData(() => techniciensApi.list());
  const techniciens = data || [];
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [createdEmail, setCreatedEmail] = useState('');
  const del = useAction();

  const rows = useMemo(
    () =>
      [...techniciens]
        .sort((a, b) => a.nom_complet.localeCompare(b.nom_complet, 'fr'))
        .filter((t) => `${t.nom_complet} ${t.email} ${t.telephone || ''} ${t.cin || ''}`.toLowerCase().includes(query.trim().toLowerCase())),
    [techniciens, query]
  );

  const actifs = techniciens.filter((t) => t.est_actif).length;

  const columns = [
    { key: 'nom_complet', header: 'Nom complet', className: 'font-semibold text-ink' },
    { key: 'email', header: 'Email' },
    { key: 'telephone', header: 'Téléphone', render: (t) => formatPhone(t.telephone) },
    { key: 'cin', header: 'CIN', render: (t) => t.cin || '—' },
    {
      key: 'etat',
      header: 'Statut',
      render: (t) => <StatusPill tone={t.est_actif ? 'green' : 'grey'}>{t.est_actif ? 'Actif' : 'Désactivé'}</StatusPill>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (t) => (
        <RowActions>
          <IconButton icon={Pencil} label="Modifier" onClick={() => setModal({ technicien: t })} />
          <IconButton icon={Eye} label="Voir" onClick={() => setViewing(t)} />
          <IconButton
            icon={Trash2}
            label="Supprimer"
            tone="danger"
            onClick={() => {
              del.reset();
              setDeleting(t);
            }}
          />
        </RowActions>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Gérer techniciens"
        subtitle="Ajoutez et gérez les comptes des techniciens. Le mot de passe provisoire est généré automatiquement et envoyé par email."
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setCreatedEmail('');
              setModal({ technicien: null });
            }}
          >
            Ajouter un technicien
          </Button>
        }
      />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}
      {createdEmail && (
        <Notice tone="success" className="mb-4" title="Technicien ajouté">
          Un email contenant les identifiants de connexion (login et mot de passe provisoire) a été envoyé à <strong>{createdEmail}</strong>.
        </Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile tone="ink" label="Total techniciens" value={techniciens.length} />
        <StatTile tone="green" label="Comptes actifs" value={actifs} />
        <StatTile tone="grey" label="Comptes désactivés" value={techniciens.length - actifs} />
      </div>

      <label className="relative mt-6 block sm:w-[380px]">
        <span className="sr-only">Rechercher un technicien</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un technicien…"
          className="h-11 w-full rounded-xl border border-line bg-white pl-4 pr-11 text-sm outline-none placeholder:text-ink-muted focus:border-brand focus:ring-4 focus:ring-brand/15"
        />
        <Search className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink" aria-hidden="true" />
      </label>

      <DataTable
        className="mt-5"
        columns={columns}
        rows={rows}
        loading={loading}
        minWidth={820}
        empty={{ title: 'Aucun technicien', text: 'Ajoutez un premier technicien avec le bouton « Ajouter un technicien ».' }}
      />

      <TechnicienModal
        open={!!modal}
        technicien={modal?.technicien}
        onClose={() => setModal(null)}
        onSaved={(saved, isNew) => {
          setModal(null);
          if (isNew) setCreatedEmail(saved.email);
          reload({ silent: true });
        }}
      />

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.nom_complet} description={viewing?.email}>
        {viewing && (
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoTile label="Statut">{viewing.est_actif ? 'Actif' : 'Désactivé'}</InfoTile>
            <InfoTile label="Premier mot de passe">{viewing.doit_changer_mot_de_passe ? 'À modifier à la 1re connexion' : 'Modifié'}</InfoTile>
            <InfoTile label="Téléphone">{formatPhone(viewing.telephone)}</InfoTile>
            <InfoTile label="CIN">{viewing.cin || '—'}</InfoTile>
            <InfoTile label="Créé le">{formatDate(viewing.date_creation)}</InfoTile>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Supprimer ce technicien ?"
        subtitle="Le compte Keycloak et la fiche associée seront supprimés."
        confirmLabel="Supprimer"
        loading={del.loading}
        error={del.error}
        onConfirm={async () => {
          const ok = await del.run(() => techniciensApi.remove(deleting.id));
          if (ok) {
            setDeleting(null);
            reload({ silent: true });
          }
        }}
      >
        Voulez-vous vraiment supprimer le technicien <strong>{deleting?.nom_complet}</strong> ?
      </ConfirmDialog>
    </>
  );
};
