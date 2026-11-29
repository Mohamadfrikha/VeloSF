import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Eye, Play, Wrench } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { Card, EmptyState, InfoTile, Notice, PageHeader, statusPill } from '../../components/ui/Display';
import { byId, useAction, useData } from '../../hooks/useData';
import { camionsApi, itinerairesApi, missionsApi } from '../../services/resources';
import { MISSION_STATUTS } from '../../utils/constants';
import { formatDate, shortCode } from '../../utils/formatters';

export const TechMissionsPage = () => {
  const navigate = useNavigate();
  const { data, loading, error } = useData(() => Promise.all([missionsApi.mine(), itinerairesApi.list(), camionsApi.list()]));
  const [missions = [], itineraires = [], camions = []] = data || [];
  const [selectedId, setSelectedId] = useState(null);
  const start = useAction();

  const maps = useMemo(() => ({ itineraires: byId(itineraires), camions: byId(camions) }), [itineraires, camions]);
  const rows = useMemo(
    () => [...missions].sort((a, b) => new Date(a.date_debut || a.date_creation) - new Date(b.date_debut || b.date_creation)),
    [missions]
  );
  const selected = rows.find((m) => m.id === selectedId) || rows.find((m) => m.statut !== 'TERMINEE') || rows[0];
  const iti = selected && maps.itineraires[selected.itineraire_id];
  const camion = selected && maps.camions[selected.camion_id];

  const columns = [
    { key: 'code', header: 'N° ordre', className: 'whitespace-nowrap font-semibold text-ink', render: (m) => shortCode('OM', m.id) },
    { key: 'iti', header: 'Itinéraire', render: (m) => maps.itineraires[m.itineraire_id]?.nom || '—' },
    { key: 'camion', header: 'Camion', render: (m) => maps.camions[m.camion_id]?.immatriculation || '—' },
    { key: 'date', header: 'Date', render: (m) => formatDate(m.date_debut) },
    { key: 'statut', header: 'Statut', render: (m) => statusPill(MISSION_STATUTS, m.statut) },
    { key: 'detail', header: 'Détail', render: (m) => <IconButton icon={Eye} label="Voir le détail" onClick={() => setSelectedId(m.id)} /> },
  ];

  const demarrer = async () => {
    const ok = await start.run(() => missionsApi.update(selected.id, { statut: 'EN_COURS' }));
    if (ok) navigate(`/technicien/missions/${selected.id}`);
  };

  return (
    <>
      <PageHeader title="Mes ordres de mission" subtitle="Consultez les itinéraires de répartition qui vous sont affectés." />
      {(error || start.error) && <Notice tone="error" className="mb-4">{error || start.error}</Notice>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:items-start">
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          minWidth={560}
          onRowClick={(m) => setSelectedId(m.id)}
          selectedKey={selected?.id}
          empty={{ title: 'Aucun ordre de mission', text: 'Les ordres que le responsable vous affecte apparaîtront ici.' }}
        />
        {!loading && (
          <Card className="p-6">
            {!selected ? (
              <EmptyState icon={ClipboardList} title="Aucun ordre sélectionné" />
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-ink">
                      {shortCode('OM', selected.id)} · {iti?.nom || selected.titre}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">Affecté par le responsable du parc</p>
                  </div>
                  {statusPill(MISSION_STATUTS, selected.statut)}
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <InfoTile label="Itinéraire">
                    {shortCode('IT', selected.itineraire_id)} · {selected.etapes?.length || 0} arrêt{selected.etapes?.length > 1 ? 's' : ''}
                  </InfoTile>
                  <InfoTile label="Camion">{camion ? `${camion.immatriculation} · ${camion.capacite} vélos` : '—'}</InfoTile>
                  <InfoTile label="Date prévue">{formatDate(selected.date_debut)}</InfoTile>
                </div>
                <InfoTile label="Instructions" className="mt-3">
                  <span className="font-medium">{selected.description || iti?.description || 'Aucune instruction particulière.'}</span>
                </InfoTile>
                <div className="mt-5 flex justify-end">
                  {selected.statut === 'EN_ATTENTE' && (
                    <Button variant="success" icon={Wrench} loading={start.loading} onClick={demarrer}>
                      Démarrer la mission
                    </Button>
                  )}
                  {selected.statut === 'EN_COURS' && (
                    <Button variant="success" icon={Play} to={`/technicien/missions/${selected.id}`}>
                      Reprendre la mission
                    </Button>
                  )}
                </div>
              </>
            )}
          </Card>
        )}
      </div>
    </>
  );
};
