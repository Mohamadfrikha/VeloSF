import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable, RowActions } from '../../components/ui/DataTable';
import { InfoTile, Notice, PageHeader, StatTile, StatusPill, statusPill } from '../../components/ui/Display';
import { Select } from '../../components/ui/Form';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { CamionModal } from '../../components/forms/EntityModals';
import { byId, useAction, useData } from '../../hooks/useData';
import { camionsApi, itinerairesApi, missionsApi } from '../../services/resources';
import { MISSION_STATUTS } from '../../utils/constants';
import { code, formatDate, shortCode } from '../../utils/formatters';

export const CamionsPage = () => {
  const [params, setParams] = useSearchParams();
  const { data, loading, error, reload } = useData(() =>
    Promise.all([
      camionsApi.list(),
      missionsApi.list().catch(() => []),
      itinerairesApi.list().catch(() => []),
    ])
  );
  const [camions = [], missions = [], itineraires = []] = data || [];
  const [query, setQuery] = useState('');
  const [dispo, setDispo] = useState('');
  const [modal, setModal] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const del = useAction();

  useEffect(() => {
    if (params.get('nouveau') === '1') {
      setModal({ camion: null });
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const sorted = useMemo(
    () => [...camions].sort((a, b) => new Date(a.date_creation) - new Date(b.date_creation)),
    [camions]
  );
  const codes = useMemo(() => Object.fromEntries(sorted.map((c, i) => [c.id, code('CM', i)])), [sorted]);
  const itinerairesById = useMemo(() => byId(itineraires), [itineraires]);

  const missionsByCamion = useMemo(() => {
    const grouped = {};
    missions.forEach((m) => {
      if (!grouped[m.camion_id]) grouped[m.camion_id] = [];
      grouped[m.camion_id].push(m);
    });
    Object.values(grouped).forEach((list) =>
      list.sort((a, b) => new Date(b.date_debut || b.date_creation) - new Date(a.date_debut || a.date_creation))
    );
    return grouped;
  }, [missions]);

  const rows = useMemo(
    () =>
      sorted
        .filter((c) =>
          `${codes[c.id]} ${c.immatriculation} ${c.description || ''}`
            .toLowerCase()
            .includes(query.trim().toLowerCase())
        )
        .filter((c) => !dispo || (dispo === 'DISPONIBLE' ? c.est_disponible : !c.est_disponible)),
    [sorted, codes, query, dispo]
  );

  const disponibles = camions.filter((c) => c.est_disponible);
  const indisponibles = camions.length - disponibles.length;
  const totalCapacite = camions.reduce((sum, c) => sum + (Number(c.capacite) || 0), 0);
  const dispoCapacite = disponibles.reduce((sum, c) => sum + (Number(c.capacite) || 0), 0);

  const columns = [
    { key: 'code', header: 'Code', className: 'whitespace-nowrap font-semibold text-ink', render: (c) => codes[c.id] },
    { key: 'immatriculation', header: 'Immatriculation', className: 'whitespace-nowrap font-semibold text-ink' },
    {
      key: 'capacite',
      header: 'Capacité',
      className: 'whitespace-nowrap text-ink-muted',
      render: (c) => `${c.capacite} vélo${c.capacite > 1 ? 's' : ''}`,
    },
    {
      key: 'missions',
      header: 'Missions',
      render: (c) => missionsByCamion[c.id]?.length || 0,
    },
    {
      key: 'statut',
      header: 'Disponibilité',
      render: (c) => (
        <StatusPill tone={c.est_disponible ? 'green' : 'orange'}>
          {c.est_disponible ? 'Disponible' : 'Indisponible'}
        </StatusPill>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      className: 'max-w-[260px] truncate text-ink-muted',
      render: (c) => c.description || '—',
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (c) => (
        <RowActions>
          <IconButton icon={Pencil} label="Modifier" onClick={() => setModal({ camion: c })} />
          <IconButton icon={Eye} label="Voir" onClick={() => setViewing(c)} />
          <IconButton
            icon={Trash2}
            label="Supprimer"
            tone="danger"
            onClick={() => {
              del.reset();
              setDeleting(c);
            }}
          />
        </RowActions>
      ),
    },
  ];

  const viewingMissions = viewing ? missionsByCamion[viewing.id] || [] : [];

  return (
    <>
      <PageHeader
        title="Camions"
        subtitle="Gérez la flotte de camions dédiée au rééquilibrage et au transport des vélos."
        actions={
          <Button icon={Plus} onClick={() => setModal({ camion: null })}>
            Ajouter un camion
          </Button>
        }
      />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile tone="ink" label="Total camions" value={camions.length} />
        <StatTile tone="green" label="Disponibles" value={disponibles.length} />
        <StatTile tone="orange" label="Indisponibles" value={indisponibles} />
        <StatTile tone="blue" label="Capacité totale" value={`${totalCapacite} vélos`} hint={`${dispoCapacite} vélos disponibles`} />
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <label className="relative block sm:w-[400px]">
          <span className="sr-only">Rechercher un camion</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un camion…"
            className="h-11 w-full rounded-xl border border-line bg-white pl-4 pr-11 text-sm outline-none placeholder:text-ink-muted focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
          <Search className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink" aria-hidden="true" />
        </label>
        <Select value={dispo} onChange={(e) => setDispo(e.target.value)} className="!h-11 !bg-white sm:!w-[220px]" aria-label="Filtrer par disponibilité">
          <option value="">Toutes les disponibilités</option>
          <option value="DISPONIBLE">Disponible</option>
          <option value="INDISPONIBLE">Indisponible</option>
        </Select>
      </div>

      <DataTable
        className="mt-5"
        columns={columns}
        rows={rows}
        loading={loading}
        minWidth={900}
        empty={{ title: 'Aucun camion', text: 'Ajoutez le premier camion de votre flotte.' }}
      />

      <CamionModal
        open={!!modal}
        camion={modal?.camion}
        onClose={() => setModal(null)}
        onSaved={() => {
          setModal(null);
          reload({ silent: true });
        }}
      />

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        size="lg"
        title={viewing?.immatriculation}
        description={viewing && codes[viewing.id]}
      >
        {viewing && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoTile label="Disponibilité">{viewing.est_disponible ? 'Disponible' : 'Indisponible'}</InfoTile>
              <InfoTile label="Capacité">{viewing.capacite} vélo{viewing.capacite > 1 ? 's' : ''}</InfoTile>
              <InfoTile label="Missions assignées">{viewingMissions.length}</InfoTile>
              <InfoTile label="Ajouté le">{formatDate(viewing.date_creation)}</InfoTile>
              {viewing.description && (
                <InfoTile label="Description" className="sm:col-span-2">
                  {viewing.description}
                </InfoTile>
              )}
            </div>

            <div className="rounded-xl border border-line bg-page p-4">
              <p className="text-[13px] font-semibold text-ink">Ordres de mission associés</p>
              {viewingMissions.length === 0 ? (
                <p className="mt-2 text-sm text-ink-muted">Aucune mission assignée à ce camion.</p>
              ) : (
                <ul className="mt-2 divide-y divide-line">
                  {viewingMissions.slice(0, 5).map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <span className="min-w-0 truncate">
                        <span className="font-semibold text-ink">{shortCode('OM', m.id)}</span>
                        <span className="text-ink-muted">
                          {' · '}
                          {itinerairesById[m.itineraire_id]?.nom || m.titre}
                          {' · '}
                          {formatDate(m.date_debut)}
                        </span>
                      </span>
                      {statusPill(MISSION_STATUTS, m.statut)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Supprimer ce camion ?"
        subtitle="Cette action est définitive."
        confirmLabel="Supprimer"
        loading={del.loading}
        error={del.error}
        onConfirm={async () => {
          const ok = await del.run(() => camionsApi.remove(deleting.id));
          if (ok) {
            setDeleting(null);
            reload({ silent: true });
          }
        }}
      >
        Le camion <strong>{deleting?.immatriculation}</strong> sera supprimé.
        {(missionsByCamion[deleting?.id]?.length || 0) > 0 &&
          ` ${missionsByCamion[deleting.id].length} mission(s) y sont rattachées : un camion utilisé par une mission ne peut pas être supprimé.`}
      </ConfirmDialog>
    </>
  );
};
