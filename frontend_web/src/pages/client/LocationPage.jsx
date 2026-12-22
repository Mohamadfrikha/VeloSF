import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Bike, Check, CheckCircle2, CreditCard } from 'lucide-react';
import { ClientTitle } from '../../layouts/ClientLayout';
import { Button } from '../../components/ui/Button';
import { Field, Select } from '../../components/ui/Form';
import { Card, EmptyState, Notice, StatusPill } from '../../components/ui/Display';
import { Loader } from '../../components/ui/Loader';
import { ReclamationModal } from '../../components/forms/ReclamationModal';
import { byId, useData } from '../../hooks/useData';
import { useGeolocation } from '../../hooks/useGeolocation';
import { useAuth } from '../../context/AuthContext';
import { cartesApi, locationsApi, stationsApi, typesVeloApi, velosApi } from '../../services/resources';
import { errorMessage } from '../../api/client';
import { computeStationStats } from '../../utils/stations';
import { distanceMeters, formatDT, formatDateTimeShort, formatDuration, formatElapsed } from '../../utils/formatters';

const SummaryRow = ({ label, children }) => (
  <div className="flex items-center justify-between gap-4 text-sm">
    <span className="text-ink-muted">{label}</span>
    <span className="text-right font-semibold text-ink">{children}</span>
  </div>
);

const useNow = (active) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
};

/* ---------------------------- Louer (maquette 15) ---------------------------- */
const RentView = ({ velo, station, type, cartes, velos, stations, onRented, onReported }) => {
  const navigate = useNavigate();
  const { isOccasionnel } = useAuth();
  const actives = cartes.filter((c) => c.statut === 'ACTIVE' && (!c.date_fin || new Date(c.date_fin) > new Date()));
  const [carteId, setCarteId] = useState(actives[0]?.id || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recOpen, setRecOpen] = useState(false);
  const carte = actives.find((c) => c.id === carteId);

  const rent = async () => {
    setError('');
    setLoading(true);
    try {
      await locationsApi.create({ velo_id: velo.id, carte_id: carteId, station_depart_id: station.id });
      onRented();
    } catch (err) {
      setError(errorMessage(err, 'La location a échoué.'));
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <ClientTitle title="Louer un vélo" subtitle="Vérifiez les informations avant de confirmer." />
      <div className="rounded-2xl bg-ink px-6 py-7 text-center text-white">
        <span className="mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full bg-brand text-ink">
          <Bike className="h-8 w-8" aria-hidden="true" />
        </span>
        <p className="mt-4 text-2xl font-bold">{velo.numero_serie}</p>
        <p className="mt-1 text-sm text-white/75">
          {type?.nom || 'Vélo'} · {velo.couleur}
        </p>
      </div>

      <Card className="mt-4 space-y-3.5 px-4 py-4">
        <SummaryRow label="Station de départ">{station.nom}</SummaryRow>
        <SummaryRow label="Début">Maintenant</SummaryRow>
        <SummaryRow label="Type de compte">{isOccasionnel ? 'Occasionnel' : 'Abonné'}</SummaryRow>
        {carte?.date_fin && <SummaryRow label="Carte valable jusqu’au">{formatDateTimeShort(carte.date_fin)}</SummaryRow>}
      </Card>

      <div className="mt-5">
        {actives.length === 0 ? (
          <Notice tone="warning" title="Aucune carte active">
            {isOccasionnel ? (
              <>
                Demandez une <Link className="font-semibold underline" to="/carte-courte-duree">carte de courte durée</Link> pour louer ce vélo.
              </>
            ) : (
              'Votre carte d’adhésion n’est pas active. Contactez le service VéloSf.'
            )}
          </Notice>
        ) : actives.length === 1 ? (
          <Field label="Numéro de carte d’adhésion">
            <div className="flex h-[52px] items-center justify-between rounded-xl border-2 border-brand bg-white px-4 text-[15px] text-ink">
              <span>{actives[0].numero_carte}</span>
              <Check className="h-5 w-5 text-ink-muted" aria-hidden="true" />
            </div>
          </Field>
        ) : (
          <Field label="Carte utilisée">
            <Select value={carteId} onChange={(e) => setCarteId(e.target.value)} className="bg-white">
              {actives.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.numero_carte} · {c.type_carte === 'TEMPORAIRE' ? 'Courte durée' : 'Abonnement'}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>

      {error && <Notice tone="error" className="mt-4">{error}</Notice>}

      <div className="mt-5 space-y-3">
        <Button variant="success" size="lg" block loading={loading} disabled={!carteId} onClick={rent}>
          Louer ce vélo
        </Button>
        <Button variant="outline" size="lg" block onClick={() => navigate(`/espace/stations/${station.id}`)}>
          Annuler
        </Button>
      </div>
      <div className="mt-5 flex flex-col items-center gap-3 text-center text-sm">
        <Link to={`/espace/stations/${station.id}`} className="font-medium text-ink underline underline-offset-2">
          Vélo en mauvais état ? Le laisser et en choisir un autre.
        </Link>
        <button
          type="button"
          onClick={() => setRecOpen(true)}
          className="inline-flex items-center gap-1.5 font-medium text-warning hover:underline"
        >
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          Signaler un problème sur ce vélo
        </button>
      </div>

      <ReclamationModal
        open={recOpen}
        onClose={() => setRecOpen(false)}
        velos={velos}
        stations={stations}
        preset={{ velo_id: velo.id, station_id: station.id }}
        onSaved={() => {
          setRecOpen(false);
          onReported();
        }}
      />
    </div>
  );
};

/* --------------------------- Déposer (maquette 16) --------------------------- */
const ReturnView = ({ location, velo, type, carte, stations, stats, onReturned }) => {
  const now = useNow(true);
  const position = useGeolocation();
  const candidates = useMemo(() => {
    const list = stations.filter((s) => s.est_active);
    if (position) {
      list.sort(
        (a, b) =>
          distanceMeters(position, { lat: a.latitude, lon: a.longitude }) -
          distanceMeters(position, { lat: b.latitude, lon: b.longitude })
      );
    }
    return list;
  }, [stations, position]);

  const [stationId, setStationId] = useState('');
  const chosen = stationId || candidates.find((s) => stats[s.id]?.libres > 0)?.id || candidates[0]?.id || '';
  const libres = stats[chosen]?.libres ?? 0;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const restituer = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await locationsApi.retour(location.id, chosen);
      onReturned(res);
    } catch (err) {
      setError(errorMessage(err, 'La restitution a échoué.'));
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <ClientTitle title="Déposer un vélo" subtitle="Choisissez une station d’arrivée avec des places libres." />
      <div className="flex items-end justify-between gap-4 rounded-2xl bg-ink px-5 py-6 text-white">
        <div>
          <p className="text-sm text-white/80">Location en cours</p>
          <p className="mt-2 text-[34px] font-bold leading-none tracking-wide text-brand" aria-live="off">
            {formatElapsed(location.date_depart, now)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[17px] font-bold">{velo?.numero_serie || 'Vélo'}</p>
          <p className="mt-1 text-sm text-white/75">{type?.nom || ''}</p>
        </div>
      </div>

      <Card className="mt-4 px-4 py-4">
        <label htmlFor="station-arrivee" className="text-[13px] text-ink-muted">
          Station d’arrivée
        </label>
        <div className="mt-1 flex items-center justify-between gap-3">
          <select
            id="station-arrivee"
            value={chosen}
            onChange={(e) => setStationId(e.target.value)}
            className="min-w-0 flex-1 cursor-pointer appearance-none bg-transparent text-[17px] font-semibold text-ink outline-none"
          >
            {candidates.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nom}
              </option>
            ))}
          </select>
          <StatusPill tone={libres > 0 ? 'green' : 'red'}>
            {libres > 1 ? `${libres} places libres` : libres === 1 ? '1 place libre' : 'Station pleine'}
          </StatusPill>
        </div>
      </Card>

      {carte?.type_carte === 'TEMPORAIRE' && (
        <div className="mt-4 flex gap-3 rounded-2xl bg-brand-soft px-4 py-4 text-sm leading-relaxed text-ink">
          <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
          <p>Utilisateur occasionnel : rendez aussi votre carte de courte durée à la borne. Votre garantie vous est restituée.</p>
        </div>
      )}

      {error && <Notice tone="error" className="mt-4">{error}</Notice>}

      <Button variant="success" size="lg" block className="mt-5" loading={loading} disabled={!chosen || libres === 0} onClick={restituer}>
        Restituer le vélo
      </Button>
    </div>
  );
};

/* ----------------------------------- Page ----------------------------------- */
export const LocationPage = () => {
  const [params, setParams] = useSearchParams();
  const veloParam = params.get('velo');
  const [returned, setReturned] = useState(null);
  const [reported, setReported] = useState(false);
  const { data, loading, error, reload } = useData(() =>
    Promise.all([locationsApi.mine(), cartesApi.mine(), stationsApi.list(), velosApi.list(), typesVeloApi.list()])
  );

  if (loading) return <Loader />;
  if (error) return <Notice tone="error">{error}</Notice>;

  const [locations, cartes, stations, velos, types] = data;
  const velosById = byId(velos);
  const typesById = byId(types);
  const stats = computeStationStats(stations, velos);
  const active = locations.find((l) => l.statut === 'EN_COURS');

  if (returned) {
    return (
      <div className="mx-auto max-w-md text-center">
        <span className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-full bg-brand-soft text-brand">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-[26px] font-bold text-ink">Vélo restitué</h1>
        <p className="mt-2 text-[15px] text-ink-muted">{returned.message}</p>
        <Card className="mt-6 space-y-3 px-5 py-4 text-left">
          <SummaryRow label="Durée">{formatDuration(returned.location.date_depart, returned.location.date_retour)}</SummaryRow>
          {returned.garantie_remboursee && (
            <SummaryRow label="Garantie remboursée">{formatDT(returned.garantie_remboursee)}</SummaryRow>
          )}
        </Card>
        <Button to="/espace/stations" variant="cta" size="lg" block className="mt-6">
          Retour aux stations
        </Button>
      </div>
    );
  }

  if (active) {
    const velo = velosById[active.velo_id];
    return (
      <ReturnView
        location={active}
        velo={velo}
        type={typesById[velo?.type_velo_id]}
        carte={cartes.find((c) => c.id === active.carte_id)}
        stations={stations}
        stats={stats}
        onReturned={(res) => {
          setReturned(res);
          setParams({}, { replace: true });
        }}
      />
    );
  }

  const velo = veloParam && velosById[veloParam];
  const station = velo && stations.find((s) => s.id === velo.station_id);
  if (velo && station && velo.statut === 'DISPONIBLE') {
    return (
      <RentView
        velo={velo}
        station={station}
        type={typesById[velo.type_velo_id]}
        cartes={cartes}
        velos={velos}
        stations={stations}
        onRented={() => {
          setParams({}, { replace: true });
          reload();
        }}
        onReported={() => {
          setReported(true);
          setParams({}, { replace: true });
          reload();
        }}
      />
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <ClientTitle title="Location" />
      {reported && (
        <Notice tone="success" className="mb-4" title="Réclamation enregistrée">
          Merci ! Le responsable va examiner votre signalement. Vous pouvez suivre son statut depuis{' '}
          <Link to="/espace/compte" className="font-semibold underline">Mon compte</Link>.
        </Notice>
      )}
      {veloParam && !reported && <Notice tone="warning" className="mb-4">Ce vélo n’est plus disponible. Choisissez-en un autre.</Notice>}
      <Card>
        <EmptyState
          icon={Bike}
          title="Aucune location en cours"
          action={
            <Button to="/espace/stations" variant="success">
              Trouver une station
            </Button>
          }
        >
          Choisissez une station proche puis un vélo disponible pour commencer.
        </EmptyState>
      </Card>
    </div>
  );
};
