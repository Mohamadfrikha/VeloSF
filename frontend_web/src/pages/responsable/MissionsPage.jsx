import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable, RowActions } from '../../components/ui/DataTable';
import { InfoTile, Notice, PageHeader, statusPill } from '../../components/ui/Display';
import { Field, Input, Select, Textarea } from '../../components/ui/Form';
import { ConfirmDialog, Modal, ModalActions } from '../../components/ui/Modal';
import { sortEtapes, StopsList } from '../../components/missions/Stops';
import { byId, useAction, useData } from '../../hooks/useData';
import { camionsApi, itinerairesApi, missionsApi, stationsApi, utilisateursApi } from '../../services/resources';
import { MISSION_STATUTS } from '../../utils/constants';
import { formatDate, fromDateInput, shortCode, toDateInput } from '../../utils/formatters';
import { stationCodes } from '../../utils/stations';

const MissionModal = ({ open, onClose, mission, refs, onSaved }) => {
  const [form, setForm] = useState({});
  const { loading, error, run, reset } = useAction();

  useEffect(() => {
    if (!open) return;
    reset();
    setForm(
      mission
        ? {
            technicien_id: mission.technicien_id,
            itineraire_id: mission.itineraire_id,
            date_debut: toDateInput(mission.date_debut),
            statut: mission.statut,
            description: mission.description || '',
          }
        : { technicien_id: '', itineraire_id: '', date_debut: toDateInput(new Date()), statut: 'EN_ATTENTE', description: '' }
    );
  }, [open, mission, reset]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const selectedItineraire = refs.itineraires.find((i) => i.id === form.itineraire_id);
  const resolvedCamionId = selectedItineraire?.camion_id || mission?.camion_id || null;
  const selectedCamion = resolvedCamionId ? refs.camionsById[resolvedCamionId] : null;
  const previewEtapes = sortEtapes(
    selectedItineraire?.etapes?.length ? selectedItineraire.etapes : mission?.etapes
  );
  const missingCamion = !!selectedItineraire && !resolvedCamionId;

  const submit = async (e) => {
    e.preventDefault();
    if (missingCamion) return;
    const payload = {
      titre: `Ordre · ${selectedItineraire?.nom || 'Répartition'}`.slice(0, 100),
      description: form.description.trim() || null,
      technicien_id: form.technicien_id,
      itineraire_id: form.itineraire_id,
      date_debut: fromDateInput(form.date_debut),
    };
    const saved = await run(async () => {
      if (mission) {
        return missionsApi.update(mission.id, {
          ...payload,
          camion_id: resolvedCamionId,
          statut: form.statut,
        });
      }
      return missionsApi.create({
        ...payload,
        statut: 'EN_ATTENTE',
      });
    });
    if (saved) onSaved();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={mission ? `Modifier l’ordre ${shortCode('OM', mission.id)}` : 'Nouvel ordre de mission'}
      description="Confiez un itinéraire de répartition à un technicien."
    >
      <form id="mission-form" onSubmit={submit} className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        {refs.techError && <Notice tone="warning">{refs.techError}</Notice>}
        {missingCamion && (
          <Notice tone="warning">
            Cet itinéraire n’a pas encore de camion attribué. Modifiez l’itinéraire pour lui associer un camion avant de créer l’ordre.
          </Notice>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Technicien" required>
            <Select required value={form.technicien_id || ''} onChange={set('technicien_id')}>
              <option value="" disabled>
                Sélectionner un technicien
              </option>
              {refs.techniciens.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nom_complet}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Itinéraire" required>
            <Select required value={form.itineraire_id || ''} onChange={set('itineraire_id')}>
              <option value="" disabled>
                Sélectionner un itinéraire
              </option>
              {refs.itineraires.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nom}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Date prévue" required>
            <Input required type="date" value={form.date_debut || ''} onChange={set('date_debut')} />
          </Field>
          {mission && (
            <Field label="Statut">
              <Select value={form.statut} onChange={set('statut')}>
                {Object.entries(MISSION_STATUTS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </div>

        {selectedItineraire && (
          <div className="space-y-3 rounded-xl border border-line bg-page p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-ink">Détails de l’itinéraire</span>
              <span className="text-ink-muted">
                Camion : <strong className="text-ink">{selectedCamion ? `${selectedCamion.immatriculation} · ${selectedCamion.capacite} vélos` : 'Non attribué'}</strong>
              </span>
            </div>
            {previewEtapes.length > 0 ? (
              <StopsList etapes={previewEtapes} stationsById={refs.stationsById} codes={refs.codes} />
            ) : (
              <p className="text-xs text-ink-muted">Aucune station définie sur cet itinéraire.</p>
            )}
          </div>
        )}

        <Field label="Instructions">
          <Textarea maxLength={500} value={form.description || ''} onChange={set('description')} placeholder="Consignes complémentaires pour le technicien…" />
        </Field>

        <ModalActions onCancel={onClose} form="mission-form" loading={loading} submitLabel={mission ? 'Enregistrer' : 'Créer l’ordre'} />
      </form>
    </Modal>
  );
};

const settle = (p, fallback) => p.catch((err) => ({ __error: err, fallback }));

export const MissionsPage = () => {
  const [params, setParams] = useSearchParams();
  const { data, loading, error, reload } = useData(() =>
    Promise.all([
      missionsApi.list(),
      itinerairesApi.list(),
      camionsApi.list(),
      stationsApi.list(),
      utilisateursApi.list(),
      settle(utilisateursApi.techniciens(), []),
    ])
  );
  const [missions = [], itineraires = [], camions = [], stations = [], utilisateurs = [], techRes = []] = data || [];
  const techError = techRes?.__error
    ? 'La liste des techniciens n’a pas pu être chargée depuis Keycloak (client d’administration non configuré ?).'
    : '';
  const techniciens = techRes?.__error ? [] : techRes;

  const [modal, setModal] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const del = useAction();

  useEffect(() => {
    if (params.get('nouveau') === '1') {
      setModal({ mission: null });
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const maps = useMemo(
    () => ({
      users: byId(utilisateurs),
      itineraires: byId(itineraires),
      camions: byId(camions),
      stations: byId(stations),
      codes: stationCodes(stations),
    }),
    [utilisateurs, itineraires, camions, stations]
  );
  const rows = useMemo(() => [...missions].sort((a, b) => new Date(b.date_creation) - new Date(a.date_creation)), [missions]);

  const columns = [
    { key: 'code', header: 'N° ordre', className: 'whitespace-nowrap font-semibold text-ink', render: (m) => shortCode('OM', m.id) },
    { key: 'tech', header: 'Technicien', render: (m) => maps.users[m.technicien_id]?.nom_complet || '—' },
    { key: 'iti', header: 'Itinéraire', render: (m) => maps.itineraires[m.itineraire_id]?.nom || '—' },
    { key: 'camion', header: 'Camion', render: (m) => maps.camions[m.camion_id]?.immatriculation || '—' },
    { key: 'date', header: 'Date prévue', render: (m) => formatDate(m.date_debut) },
    { key: 'statut', header: 'Statut', render: (m) => statusPill(MISSION_STATUTS, m.statut) },
    {
      key: 'actions',
      header: 'Actions',
      render: (m) => (
        <RowActions>
          <IconButton icon={Pencil} label="Modifier" onClick={() => setModal({ mission: m })} />
          <IconButton icon={Eye} label="Voir" onClick={() => setViewing(m)} />
          <IconButton
            icon={Trash2}
            label="Supprimer"
            tone="danger"
            onClick={() => {
              del.reset();
              setDeleting(m);
            }}
          />
        </RowActions>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Ordres de mission"
        subtitle="Affectez les itinéraires de répartition des vélos aux techniciens."
        actions={
          <Button icon={Plus} onClick={() => setModal({ mission: null })}>
            Nouvel ordre
          </Button>
        }
      />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}
      <DataTable columns={columns} rows={rows} loading={loading} minWidth={980} empty={{ title: 'Aucun ordre de mission' }} />

      <MissionModal
        open={!!modal}
        mission={modal?.mission}
        onClose={() => setModal(null)}
        refs={{ techniciens, techError, itineraires, camionsById: maps.camions, stationsById: maps.stations, codes: maps.codes }}
        onSaved={() => {
          setModal(null);
          reload({ silent: true });
        }}
      />

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        size="lg"
        title={viewing && `${shortCode('OM', viewing.id)} · ${maps.itineraires[viewing.itineraire_id]?.nom || viewing.titre}`}
        description={viewing && `Affecté à ${maps.users[viewing.technicien_id]?.nom_complet || 'un technicien'}`}
      >
        {viewing && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <InfoTile label="Camion">{maps.camions[viewing.camion_id]?.immatriculation || '—'}</InfoTile>
              <InfoTile label="Date prévue">{formatDate(viewing.date_debut)}</InfoTile>
              <InfoTile label="Statut">{MISSION_STATUTS[viewing.statut]?.label}</InfoTile>
            </div>
            {viewing.description && <InfoTile label="Instructions">{viewing.description}</InfoTile>}
            {viewing.etapes?.length > 0 && (
              <StopsList etapes={sortEtapes(viewing.etapes)} stationsById={maps.stations} codes={maps.codes} />
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Supprimer cet ordre de mission ?"
        subtitle="Cette action est définitive."
        confirmLabel="Supprimer"
        loading={del.loading}
        error={del.error}
        onConfirm={async () => {
          const ok = await del.run(() => missionsApi.remove(deleting.id));
          if (ok) {
            setDeleting(null);
            reload({ silent: true });
          }
        }}
      >
        L’ordre <strong>{deleting && shortCode('OM', deleting.id)}</strong> et ses arrêts seront supprimés.
      </ConfirmDialog>
    </>
  );
};
