import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { DataTable, RowActions } from '../../components/ui/DataTable';
import { InfoTile, Notice, PageHeader, statusPill } from '../../components/ui/Display';
import { Field, Input, Select, Textarea } from '../../components/ui/Form';
import { ConfirmDialog, Modal, ModalActions } from '../../components/ui/Modal';
import { sortEtapes, StopsList } from '../../components/missions/Stops';
import { byId, useAction, useData } from '../../hooks/useData';
import { camionsApi, itinerairesApi, missionsApi, stationsApi, utilisateursApi } from '../../services/resources';
import { ETAPE_TYPES, MISSION_STATUTS } from '../../utils/constants';
import { formatDate, fromDateInput, shortCode, toDateInput } from '../../utils/formatters';
import { stationCodes } from '../../utils/stations';

const newEtape = () => ({ key: Math.random().toString(36).slice(2), station_id: '', type_etape: 'COLLECTE', nombre_velos: '1' });

const MissionModal = ({ open, onClose, mission, refs, onSaved }) => {
  const [form, setForm] = useState({});
  const [etapes, setEtapes] = useState([]);
  const { loading, error, run, reset } = useAction();

  useEffect(() => {
    if (!open) return;
    reset();
    setForm(
      mission
        ? {
            technicien_id: mission.technicien_id,
            itineraire_id: mission.itineraire_id,
            camion_id: mission.camion_id,
            date_debut: toDateInput(mission.date_debut),
            statut: mission.statut,
            description: mission.description || '',
          }
        : { technicien_id: '', itineraire_id: '', camion_id: '', date_debut: toDateInput(new Date()), statut: 'EN_ATTENTE', description: '' }
    );
    setEtapes(mission ? [] : [newEtape()]);
  }, [open, mission, reset]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setEtape = (key, field) => (e) =>
    setEtapes((list) => list.map((x) => (x.key === key ? { ...x, [field]: e.target.value } : x)));

  const submit = async (e) => {
    e.preventDefault();
    const itineraire = refs.itineraires.find((i) => i.id === form.itineraire_id);
    const payload = {
      titre: `Ordre · ${itineraire?.nom || 'Répartition'}`.slice(0, 100),
      description: form.description.trim() || null,
      technicien_id: form.technicien_id,
      itineraire_id: form.itineraire_id,
      camion_id: form.camion_id,
      date_debut: fromDateInput(form.date_debut),
    };
    const valid = etapes.filter((x) => x.station_id);
    const saved = await run(async () => {
      if (mission) {
        const updated = await missionsApi.update(mission.id, { ...payload, statut: form.statut });
        for (let i = 0; i < valid.length; i += 1) {
          // eslint-disable-next-line no-await-in-loop
          await missionsApi.addEtape(mission.id, {
            ordre: (mission.etapes?.length || 0) + i + 1,
            type_etape: valid[i].type_etape,
            nombre_velos: Number(valid[i].nombre_velos) || 0,
            station_id: valid[i].station_id,
          });
        }
        return updated;
      }
      return missionsApi.create({
        ...payload,
        statut: 'EN_ATTENTE',
        etapes: valid.map((x, i) => ({
          ordre: i + 1,
          type_etape: x.type_etape,
          nombre_velos: Number(x.nombre_velos) || 0,
          station_id: x.station_id,
        })),
      });
    });
    if (saved) onSaved();
  };

  const existing = sortEtapes(mission?.etapes);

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
        <div className="grid gap-4 sm:grid-cols-2">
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
          <Field label="Camion" required>
            <Select required value={form.camion_id || ''} onChange={set('camion_id')}>
              <option value="" disabled>
                Sélectionner un camion
              </option>
              {refs.camions.map((c) => (
                <option key={c.id} value={c.id} disabled={!c.est_disponible && c.id !== mission?.camion_id}>
                  {c.immatriculation} · {c.capacite} vélos{c.est_disponible ? '' : ' (indisponible)'}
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
        <Field label="Instructions">
          <Textarea maxLength={500} value={form.description || ''} onChange={set('description')} placeholder="Ordre des arrêts, nombre de vélos à déplacer…" />
        </Field>

        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink">Arrêts</p>
          {existing.length > 0 && (
            <div className="mb-3">
              <StopsList etapes={existing} stationsById={refs.stationsById} codes={refs.codes} />
            </div>
          )}
          <div className="space-y-2">
            {etapes.map((x, i) => (
              <div key={x.key} className="grid grid-cols-[1fr_auto] gap-2 rounded-xl border border-line p-2 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_88px_auto]">
                <Select aria-label={`Station de l’arrêt ${existing.length + i + 1}`} value={x.station_id} onChange={setEtape(x.key, 'station_id')} className="col-span-2 sm:col-span-1">
                  <option value="">Station…</option>
                  {refs.stations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {refs.codes[s.id]} · {s.nom}
                    </option>
                  ))}
                </Select>
                <Select aria-label="Action" value={x.type_etape} onChange={setEtape(x.key, 'type_etape')}>
                  {Object.entries(ETAPE_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
                <Input aria-label="Nombre de vélos" type="number" min={0} value={x.nombre_velos} onChange={setEtape(x.key, 'nombre_velos')} />
                <IconButton
                  icon={X}
                  label="Retirer l’arrêt"
                  size="lg"
                  className="!h-12 !w-12"
                  onClick={() => setEtapes((list) => list.filter((y) => y.key !== x.key))}
                />
              </div>
            ))}
          </div>
          <Button variant="ghost" size="sm" icon={Plus} className="mt-2" onClick={() => setEtapes((l) => [...l, newEtape()])}>
            Ajouter un arrêt
          </Button>
        </div>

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
        refs={{ techniciens, techError, itineraires, camions, stations, stationsById: maps.stations, codes: maps.codes }}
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
