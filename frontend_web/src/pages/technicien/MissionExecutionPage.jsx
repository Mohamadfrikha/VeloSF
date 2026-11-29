import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Route } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, EmptyState, InfoTile, Notice, StatusPill } from '../../components/ui/Display';
import { Loader } from '../../components/ui/Loader';
import { ConfirmDialog } from '../../components/ui/Modal';
import { etapeAction, sortEtapes, StopsList } from '../../components/missions/Stops';
import { byId, useAction, useData } from '../../hooks/useData';
import { camionsApi, itinerairesApi, missionsApi, stationsApi, velosApi } from '../../services/resources';
import { formatDate, placesLibres, shortCode } from '../../utils/formatters';
import { computeStationStats, stationCodes } from '../../utils/stations';

// Avancement des arrêts conservé sur l'appareil (le backend ne suit que le statut global).
const progressKey = (id) => `velosf_mission_${id}`;
const readProgress = (id) => {
  try {
    return JSON.parse(localStorage.getItem(progressKey(id))) || [];
  } catch {
    return [];
  }
};

export const MissionExecutionPage = () => {
  const { missionId } = useParams();
  const navigate = useNavigate();
  const { data, loading, error } = useData(
    () => Promise.all([missionsApi.mine(), itinerairesApi.list(), camionsApi.list(), stationsApi.list(), velosApi.list()]),
    [missionId]
  );
  const [done, setDone] = useState(() => readProgress(missionId));
  const [confirmEnd, setConfirmEnd] = useState(false);
  const finish = useAction();

  const [missions = [], itineraires = [], camions = [], stations = [], velos = []] = data || [];
  const mission = missions.find((m) => m.id === missionId);
  const etapes = useMemo(() => sortEtapes(mission?.etapes), [mission]);
  const stationsById = useMemo(() => byId(stations), [stations]);
  const codes = useMemo(() => stationCodes(stations), [stations]);
  const stats = useMemo(() => computeStationStats(stations, velos), [stations, velos]);

  if (loading) return <Loader />;
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!mission) {
    return (
      <Card>
        <EmptyState icon={Route} title="Ordre de mission introuvable" action={<Button to="/technicien/missions">Mes ordres de mission</Button>}>
          Cet ordre n’existe pas ou ne vous est pas affecté.
        </EmptyState>
      </Card>
    );
  }

  const iti = itineraires.find((i) => i.id === mission.itineraire_id);
  const camion = camions.find((c) => c.id === mission.camion_id);
  const currentIndex = etapes.findIndex((e) => !done.includes(e.id));
  const current = currentIndex >= 0 ? etapes[currentIndex] : null;
  const station = current && stationsById[current.station_id];
  const running = mission.statut === 'EN_COURS';

  const validerArret = () => {
    const next = [...done, current.id];
    localStorage.setItem(progressKey(mission.id), JSON.stringify(next));
    setDone(next);
  };

  const terminer = async () => {
    const ok = await finish.run(() => missionsApi.update(mission.id, { statut: 'TERMINEE', date_fin: new Date().toISOString() }));
    if (ok) {
      localStorage.removeItem(progressKey(mission.id));
      navigate('/technicien/missions', { replace: true });
    }
  };

  return (
    <>
      <Link to="/technicien/missions" className="mb-3 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Mes ordres de mission
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-[26px]">
            Mission {shortCode('OM', mission.id)} {running ? 'en cours' : mission.statut === 'TERMINEE' ? 'terminée' : ''}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {shortCode('IT', mission.itineraire_id)} · {iti?.nom || mission.titre}
            {camion ? ` · Camion ${camion.immatriculation}` : ''} · {formatDate(mission.date_debut)}
          </p>
        </div>
        {running && (
          <Button icon={Check} onClick={() => setConfirmEnd(true)}>
            Terminer la mission
          </Button>
        )}
      </div>

      {!running && (
        <Notice tone="info" className="mb-5">
          {mission.statut === 'EN_ATTENTE' ? 'Démarrez la mission depuis la liste de vos ordres pour valider les arrêts.' : 'Cette mission est clôturée.'}
        </Notice>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:items-start">
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-ink">Arrêts de l’itinéraire</h2>
            <p className="text-[13px] text-ink-muted">
              {current ? `Étape ${currentIndex + 1} sur ${etapes.length}` : `${etapes.length} arrêt${etapes.length > 1 ? 's' : ''} validé${etapes.length > 1 ? 's' : ''}`}
            </p>
          </div>
          {etapes.length ? (
            <StopsList
              etapes={etapes}
              stationsById={stationsById}
              codes={codes}
              progress={(e, i) => (done.includes(e.id) ? 'done' : i === currentIndex && running ? 'current' : 'todo')}
            />
          ) : (
            <EmptyState icon={Route} title="Aucun arrêt défini">
              Suivez les instructions de l’ordre de mission.
            </EmptyState>
          )}
        </Card>

        <Card className="p-6">
          {current && station ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-ink">
                    Arrêt {currentIndex + 1} · {codes[station.id]} · {station.nom}
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {etapeAction(current)} · {placesLibres(stats[station.id]?.libres ?? 0)}
                  </p>
                </div>
                {running && <StatusPill tone="blue">En cours</StatusPill>}
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <InfoTile label={current.type_etape === 'DEPOT' ? 'Vélos à déposer' : 'Vélos à retirer'}>{current.nombre_velos}</InfoTile>
                <InfoTile label="Vélos disponibles à la station">{stats[station.id]?.dispo ?? 0}</InfoTile>
                <InfoTile label="Places libres à la station">{stats[station.id]?.libres ?? 0}</InfoTile>
              </div>
              <InfoTile label="Observations" className="mt-3">
                <span className="font-medium">
                  {current.description ||
                    (current.type_etape === 'DEPOT'
                      ? 'Déposez les vélos dans les emplacements libres, vérifiez qu’ils sont bien verrouillés, puis validez l’arrêt.'
                      : 'Retirez les vélos indiqués, chargez-les dans le camion, puis validez l’arrêt.')}
                </span>
              </InfoTile>
              {running && (
                <div className="mt-5 flex justify-end">
                  <Button variant="success" icon={Check} onClick={validerArret}>
                    Valider l’arrêt
                  </Button>
                </div>
              )}
            </>
          ) : (
            <EmptyState icon={Check} title={etapes.length ? 'Tous les arrêts sont validés' : 'Aucun arrêt à valider'}>
              {running ? 'Vous pouvez terminer la mission.' : ''}
            </EmptyState>
          )}
          <p className="mt-4 text-xs text-ink-muted">L’avancement des arrêts est enregistré sur cet appareil.</p>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmEnd}
        onClose={() => setConfirmEnd(false)}
        onConfirm={terminer}
        title="Terminer la mission ?"
        subtitle={current ? `${etapes.length - done.length} arrêt(s) non validé(s).` : 'Tous les arrêts sont validés.'}
        confirmLabel="Terminer la mission"
        tone="primary"
        loading={finish.loading}
        error={finish.error}
      >
        L’ordre {shortCode('OM', mission.id)} passera au statut « Terminé ».
      </ConfirmDialog>
    </>
  );
};
