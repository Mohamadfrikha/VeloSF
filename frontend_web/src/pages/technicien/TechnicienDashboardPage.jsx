import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Play } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { Notice, PageHeader, StatTile, statusPill } from '../../components/ui/Display';
import { byId, useAction, useData } from '../../hooks/useData';
import { useAuth } from '../../context/AuthContext';
import { missionsApi, reclamationsApi, reparationsApi, utilisateursApi, velosApi } from '../../services/resources';
import { REPARATION_STATUTS } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

export const TechnicienDashboardPage = () => {
  const { user } = useAuth();
  const { data, loading, error, reload } = useData(() =>
    Promise.all([utilisateursApi.me(), reparationsApi.list(), reclamationsApi.list(), velosApi.list(), missionsApi.mine()])
  );
  const [me, reparations = [], reclamations = [], velos = [], missions = []] = data || [];
  const action = useAction();
  const velosById = useMemo(() => byId(velos), [velos]);
  const reclamationsById = useMemo(() => byId(reclamations), [reclamations]);

  const mine = useMemo(
    () =>
      reparations
        .filter((r) => r.technicien_id === me?.id && r.statut !== 'ANNULEE')
        .sort((a, b) => ['EN_COURS', 'EN_ATTENTE', 'TERMINEE'].indexOf(a.statut) - ['EN_COURS', 'EN_ATTENTE', 'TERMINEE'].indexOf(b.statut)),
    [reparations, me]
  );

  const update = async (rep, statut) => {
    const now = new Date().toISOString();
    const ok = await action.run(() =>
      reparationsApi.update(rep.id, statut === 'EN_COURS' ? { statut, date_debut: rep.date_debut || now } : { statut, date_fin: now })
    );
    if (ok) reload({ silent: true });
  };

  const veloOf = (rep) => velosById[reclamationsById[rep.reclamation_id]?.velo_id];

  const columns = [
    { key: 'velo', header: 'Vélo', className: 'whitespace-nowrap font-semibold text-ink', render: (r) => veloOf(r)?.numero_serie || '—' },
    { key: 'description', header: 'Intervention', render: (r) => r.description },
    { key: 'date', header: 'Prévue le', render: (r) => formatDate(r.date_debut || r.date_creation) },
    { key: 'statut', header: 'Statut', render: (r) => statusPill(REPARATION_STATUTS, r.statut) },
    {
      key: 'action',
      header: 'Action',
      render: (r) =>
        r.statut === 'EN_ATTENTE' ? (
          <Button size="sm" variant="secondary" icon={Play} onClick={() => update(r, 'EN_COURS')} disabled={action.loading}>
            Démarrer
          </Button>
        ) : r.statut === 'EN_COURS' ? (
          <Button size="sm" variant="success" icon={CheckCircle2} onClick={() => update(r, 'TERMINEE')} disabled={action.loading}>
            Terminer
          </Button>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <>
      <PageHeader title={`Bonjour${user?.prenom ? ` ${user.prenom}` : ''}`} subtitle="Vos interventions et missions du jour." />
      {(error || action.error) && <Notice tone="error" className="mb-4">{error || action.error}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile tone="orange" label="Réparations à faire" value={mine.filter((r) => r.statut === 'EN_ATTENTE').length} />
        <StatTile tone="blue" label="Réparations en cours" value={mine.filter((r) => r.statut === 'EN_COURS').length} />
        <StatTile tone="ink" label="Missions planifiées" value={missions.filter((m) => m.statut === 'EN_ATTENTE').length} />
        <StatTile tone="green" label="Réclamations déposées" value={reclamations.filter((r) => r.technicien_id === me?.id).length} />
      </div>

      <div className="mb-3 mt-8 flex items-center justify-between">
        <h2 className="text-lg font-bold text-ink">Mes réparations</h2>
        <Link to="/technicien/missions" className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink hover:underline">
          Mes ordres de mission <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
      <DataTable
        columns={columns}
        rows={mine}
        loading={loading}
        minWidth={760}
        empty={{ title: 'Aucune réparation affectée', text: 'Les réparations planifiées par le responsable apparaîtront ici.' }}
      />
      <p className="mt-3 text-xs text-ink-muted">Une réparation terminée remet automatiquement le vélo à l’état « Disponible ».</p>
    </>
  );
};
