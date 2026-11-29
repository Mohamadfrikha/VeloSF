import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable, RowActions } from '../../components/ui/DataTable';
import { InfoTile, Notice, PageHeader, statusPill } from '../../components/ui/Display';
import { Modal } from '../../components/ui/Modal';
import { ReclamationModal } from '../../components/forms/ReclamationModal';
import { byId, useData } from '../../hooks/useData';
import { reclamationsApi, reparationsApi, stationsApi, utilisateursApi, velosApi } from '../../services/resources';
import { formatDate, objetReclamation, shortCode } from '../../utils/formatters';
import { RECLAMATION_STATUTS, reclamationStatus, reparationsByReclamation } from '../../utils/reclamations';

export const TechReclamationsPage = () => {
  const { data, loading, error, reload } = useData(() =>
    Promise.all([utilisateursApi.me(), reclamationsApi.list(), reparationsApi.list(), velosApi.list(), stationsApi.list()])
  );
  const [me, reclamations = [], reparations = [], velos = [], stations = []] = data || [];
  const [modal, setModal] = useState(null);
  const [viewing, setViewing] = useState(null);

  const maps = useMemo(
    () => ({ velos: byId(velos), stations: byId(stations), reps: reparationsByReclamation(reparations) }),
    [velos, stations, reparations]
  );
  const rows = useMemo(
    () =>
      reclamations
        .filter((r) => r.technicien_id === me?.id)
        .sort((a, b) => new Date(b.date_reclamation) - new Date(a.date_reclamation))
        .map((r) => ({ ...r, etat: reclamationStatus(r, maps.reps[r.id], maps.velos[r.velo_id]) })),
    [reclamations, me, maps]
  );

  const columns = [
    { key: 'code', header: 'N°', className: 'whitespace-nowrap font-semibold text-ink', render: (r) => shortCode('REC', r.id) },
    { key: 'objet', header: 'Objet', render: (r) => objetReclamation(r.diagnostic) },
    { key: 'velo', header: 'Vélo', render: (r) => maps.velos[r.velo_id]?.numero_serie || '—' },
    { key: 'date', header: 'Date', render: (r) => formatDate(r.date_reclamation) },
    { key: 'etat', header: 'Statut', render: (r) => statusPill(RECLAMATION_STATUTS, r.etat) },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <RowActions>
          <IconButton icon={Pencil} label="Modifier le diagnostic" disabled={r.etat !== 'A_ETUDIER'} onClick={() => setModal({ reclamation: r })} />
          <IconButton icon={Eye} label="Voir" onClick={() => setViewing(r)} />
        </RowActions>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Mes réclamations"
        subtitle="Signalez et suivez les problèmes rencontrés sur les vélos."
        actions={
          <Button icon={Plus} disabled={!me} onClick={() => setModal({ reclamation: null })}>
            Nouvelle réclamation
          </Button>
        }
      />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}
      <DataTable columns={columns} rows={rows} loading={loading} minWidth={820} empty={{ title: 'Aucune réclamation déposée' }} />

      <ReclamationModal
        open={!!modal}
        reclamation={modal?.reclamation}
        onClose={() => setModal(null)}
        technicienId={me?.id}
        velos={velos}
        stations={stations}
        onSaved={() => {
          setModal(null);
          reload({ silent: true });
        }}
      />

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing && `${shortCode('REC', viewing.id)} · ${objetReclamation(viewing.diagnostic)}`}
        description={viewing && `Déposée le ${formatDate(viewing.date_reclamation)}`}
      >
        {viewing && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoTile label="Vélo">{maps.velos[viewing.velo_id]?.numero_serie || '—'}</InfoTile>
              <InfoTile label="Statut">{RECLAMATION_STATUTS[viewing.etat]?.label}</InfoTile>
            </div>
            <InfoTile label="Diagnostic">
              <span className="font-medium">{viewing.diagnostic}</span>
            </InfoTile>
          </div>
        )}
      </Modal>
    </>
  );
};
