import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, LogOut, UserRound } from 'lucide-react';
import { ClientTitle } from '../../layouts/ClientLayout';
import { Button } from '../../components/ui/Button';
import { Card, EmptyState, Notice, statusPill } from '../../components/ui/Display';
import { Loader } from '../../components/ui/Loader';
import { byId, useData } from '../../hooks/useData';
import { useAuth } from '../../context/AuthContext';
import { cartesApi, locationsApi, stationsApi, utilisateursApi, velosApi } from '../../services/resources';
import { CARTE_STATUTS, LOCATION_STATUTS, ROLE_LABELS } from '../../utils/constants';
import { formatDate, formatDateTimeShort, formatDuration, formatPhone } from '../../utils/formatters';

const settle = (p) => p.catch(() => null);

export const ComptePage = () => {
  const { user, role, logout, isOccasionnel } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error } = useData(() =>
    Promise.all([
      settle(utilisateursApi.me()),
      cartesApi.mine(),
      locationsApi.mine(),
      stationsApi.list(),
      velosApi.list(),
    ])
  );

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  if (loading) return <Loader />;
  const [profile, cartes = [], locations = [], stations = [], velos = []] = data || [];
  const stationsById = byId(stations);
  const velosById = byId(velos);

  return (
    <div className="mx-auto max-w-md md:max-w-3xl">
      <ClientTitle title="Mon compte" />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}

      <Card className="flex items-center gap-4 px-5 py-5">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand text-ink">
          <UserRound className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-ink">{profile?.nom_complet || user?.nomComplet || user?.email}</p>
          <p className="truncate text-sm text-ink-muted">{profile?.email || user?.email}</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {ROLE_LABELS[role]}
            {profile?.telephone ? ` · ${formatPhone(profile.telephone)}` : ''}
          </p>
        </div>
      </Card>

      <h2 className="mb-3 mt-8 text-lg font-bold text-ink">Mes cartes</h2>
      {cartes.length === 0 ? (
        <Card>
          <EmptyState
            icon={CreditCard}
            title="Aucune carte"
            action={
              isOccasionnel && (
                <Button to="/carte-courte-duree" variant="success">
                  Demander une carte de courte durée
                </Button>
              )
            }
          >
            {isOccasionnel ? 'Une carte de courte durée est nécessaire pour louer un vélo.' : 'Votre carte d’adhésion apparaîtra ici.'}
          </EmptyState>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {cartes.map((c) => (
            <Card key={c.id} className="px-5 py-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[17px] font-semibold text-ink">{c.numero_carte}</p>
                  <p className="mt-1 text-sm text-ink-muted">
                    {c.type_carte === 'TEMPORAIRE' ? 'Carte de courte durée' : 'Carte d’adhésion'}
                  </p>
                </div>
                {statusPill(CARTE_STATUTS, c.statut)}
              </div>
              <p className="mt-3 text-xs text-ink-muted">
                Valable du {formatDate(c.date_debut)} au {c.date_fin ? formatDateTimeShort(c.date_fin) : '—'}
              </p>
            </Card>
          ))}
        </div>
      )}
      {isOccasionnel && cartes.length > 0 && (
        <Button to="/carte-courte-duree" variant="secondary" block className="mt-3">
          Demander une nouvelle carte
        </Button>
      )}

      <h2 className="mb-3 mt-8 text-lg font-bold text-ink">Mes trajets</h2>
      <Card className="divide-y divide-line">
        {locations.length === 0 ? (
          <EmptyState title="Aucun trajet pour le moment" />
        ) : (
          locations.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  {stationsById[l.station_depart_id]?.nom || '—'} → {stationsById[l.station_arrivee_id]?.nom || '…'}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {velosById[l.velo_id]?.numero_serie || 'Vélo'} · {formatDateTimeShort(l.date_depart)} ·{' '}
                  {formatDuration(l.date_depart, l.date_retour)}
                </p>
              </div>
              {statusPill(LOCATION_STATUTS, l.statut)}
            </div>
          ))
        )}
      </Card>

      <Button variant="secondary" size="lg" block icon={LogOut} className="mt-8 !text-danger" onClick={handleLogout}>
        Se déconnecter
      </Button>
    </div>
  );
};
