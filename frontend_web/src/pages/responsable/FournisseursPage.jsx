import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable, RowActions } from '../../components/ui/DataTable';
import { InfoTile, Notice, PageHeader } from '../../components/ui/Display';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { FournisseurModal } from '../../components/forms/EntityModals';
import { useAction, useData } from '../../hooks/useData';
import { fournisseursApi, velosApi } from '../../services/resources';
import { code, formatDate, formatPhone } from '../../utils/formatters';

export const FournisseursPage = () => {
  const { data, loading, error, reload } = useData(() => Promise.all([fournisseursApi.list(), velosApi.list()]));
  const [fournisseurs = [], velos = []] = data || [];
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const del = useAction();

  const sorted = useMemo(
    () => [...fournisseurs].sort((a, b) => new Date(a.date_creation) - new Date(b.date_creation)),
    [fournisseurs]
  );
  const codes = useMemo(() => Object.fromEntries(sorted.map((f, i) => [f.id, code('FR', i)])), [sorted]);
  const livres = useMemo(() => {
    const counts = {};
    velos.forEach((v) => {
      if (v.fournisseur_id) counts[v.fournisseur_id] = (counts[v.fournisseur_id] || 0) + 1;
    });
    return counts;
  }, [velos]);
  const rows = sorted.filter((f) =>
    `${f.nom} ${f.email} ${f.adresse} ${f.telephone}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  const columns = [
    { key: 'code', header: 'Code', className: 'whitespace-nowrap font-semibold text-ink', render: (f) => codes[f.id] },
    { key: 'nom', header: 'Raison sociale' },
    { key: 'adresse', header: 'Adresse' },
    { key: 'telephone', header: 'Téléphone', render: (f) => formatPhone(f.telephone) },
    { key: 'email', header: 'Email' },
    { key: 'livres', header: 'Vélos livrés', render: (f) => livres[f.id] || 0 },
    {
      key: 'actions',
      header: 'Actions',
      render: (f) => (
        <RowActions>
          <IconButton icon={Pencil} label="Modifier" onClick={() => setModal({ fournisseur: f })} />
          <IconButton icon={Eye} label="Voir" onClick={() => setViewing(f)} />
          <IconButton
            icon={Trash2}
            label="Supprimer"
            tone="danger"
            onClick={() => {
              del.reset();
              setDeleting(f);
            }}
          />
        </RowActions>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Fournisseurs"
        subtitle="Gérez les fournisseurs de vélos et de pièces."
        actions={
          <Button icon={Plus} onClick={() => setModal({ fournisseur: null })}>
            Ajouter un fournisseur
          </Button>
        }
      />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}
      <label className="relative mb-6 block sm:w-[400px]">
        <span className="sr-only">Rechercher un fournisseur</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un fournisseur…"
          className="h-11 w-full rounded-xl border border-line bg-white pl-4 pr-11 text-sm outline-none placeholder:text-ink-muted focus:border-brand focus:ring-4 focus:ring-brand/15"
        />
        <Search className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink" aria-hidden="true" />
      </label>

      <DataTable columns={columns} rows={rows} loading={loading} minWidth={960} empty={{ title: 'Aucun fournisseur' }} />

      <FournisseurModal
        open={!!modal}
        fournisseur={modal?.fournisseur}
        onClose={() => setModal(null)}
        onSaved={() => {
          setModal(null);
          reload({ silent: true });
        }}
      />

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.nom} description={viewing && codes[viewing.id]}>
        {viewing && (
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoTile label="Email">{viewing.email}</InfoTile>
            <InfoTile label="Téléphone">{formatPhone(viewing.telephone)}</InfoTile>
            <InfoTile label="Adresse" className="sm:col-span-2">
              {viewing.adresse}
            </InfoTile>
            <InfoTile label="Vélos livrés">{livres[viewing.id] || 0}</InfoTile>
            <InfoTile label="Fournisseur depuis">{formatDate(viewing.date_creation)}</InfoTile>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Supprimer ce fournisseur ?"
        subtitle="Cette action est définitive."
        confirmLabel="Supprimer"
        loading={del.loading}
        error={del.error}
        onConfirm={async () => {
          const ok = await del.run(() => fournisseursApi.remove(deleting.id));
          if (ok) {
            setDeleting(null);
            reload({ silent: true });
          }
        }}
      >
        Le fournisseur <strong>{deleting?.nom}</strong> sera supprimé.
        {livres[deleting?.id] > 0 && ` ${livres[deleting.id]} vélo(s) y sont rattachés.`}
      </ConfirmDialog>
    </>
  );
};
