import React, { useEffect, useMemo, useState } from 'react';
import { Archive, MessageSquare, Wrench } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { Card, EmptyState, InfoTile, Notice, PageHeader, StatusPill, statusPill } from '../../components/ui/Display';
import { Field, Input, Select, Textarea } from '../../components/ui/Form';
import { ConfirmDialog, Modal, ModalActions } from '../../components/ui/Modal';
import { byId, useAction, useData } from '../../hooks/useData';
import {
  reclamationsApi,
  reparationsApi,
  stationsApi,
  typesVeloApi,
  utilisateursApi,
  velosApi,
} from '../../services/resources';
import { REPARATION_STATUTS } from '../../utils/constants';
import { formatDate, fromDateInput, objetReclamation, shortCode, toDateInput } from '../../utils/formatters';
import { RECLAMATION_STATUTS, reclamationStatus, reparationsByReclamation } from '../../utils/reclamations';

const settle = (p) => p.catch((err) => ({ __error: err }));

const PlanifierModal = ({ open, onClose, reclamation, label, techniciens, techError, onSaved }) => {
  const [form, setForm] = useState({ technicien_id: '', date: '', description: '' });
  const { loading, error, run, reset } = useAction();

  useEffect(() => {
    if (!open || !reclamation) return;
    reset();
    const isTech = techniciens.some((t) => t.id === reclamation.technicien_id);
    setForm({
      technicien_id: isTech ? reclamation.technicien_id : '',
      date: toDateInput(new Date()),
      description: `Réparation : ${objetReclamation(reclamation.diagnostic)}`,
    });
  }, [open, reclamation, techniciens, reset]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const saved = await run(() =>
      reparationsApi.create({
        reclamation_id: reclamation.id,
        technicien_id: form.technicien_id,
        description: form.description.trim(),
        statut: 'EN_ATTENTE',
        date_debut: fromDateInput(form.date),
        cout: 0,
      })
    );
    if (saved) onSaved();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Planifier une réparation"
      description={`Affectez la réparation de la réclamation ${label} à un technicien. Le vélo passera à l’état « En réparation ».`}
    >
      <form id="planifier-form" onSubmit={submit} className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        {techError && <Notice tone="warning">{techError}</Notice>}
        <Field label="Réclamation">
          <Input value={label} readOnly />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Technicien" required>
            <Select required value={form.technicien_id} onChange={set('technicien_id')}>
              <option value="" disabled>
                Sélectionner un technicien
              </option>
              {techniciens.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nom_complet}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Date d’intervention" required>
            <Input required type="date" value={form.date} onChange={set('date')} />
          </Field>
        </div>
        <Field label="Remarques" required hint="Pièces à prévoir, consignes particulières…">
          <Textarea required minLength={5} maxLength={500} value={form.description} onChange={set('description')} />
        </Field>
        <ModalActions onCancel={onClose} form="planifier-form" loading={loading} submitLabel="Planifier la réparation" />
      </form>
    </Modal>
  );
};

export const ReclamationsPage = () => {
  const { data, loading, error, reload } = useData(() =>
    Promise.all([
      reclamationsApi.list(),
      reparationsApi.list(),
      velosApi.list(),
      typesVeloApi.list(),
      stationsApi.list(),
      utilisateursApi.list(),
      settle(utilisateursApi.techniciens()),
    ])
  );
  const [reclamations = [], reparations = [], velos = [], types = [], stations = [], users = [], techRes = []] = data || [];
  const techniciens = useMemo(
    () => (techRes?.__error ? users.filter((u) => reclamations.some((r) => r.technicien_id === u.id)) : techRes),
    [techRes, users, reclamations]
  );
  const techError = techRes?.__error ? 'Liste complète des techniciens indisponible (Keycloak) : seuls ceux ayant déposé une réclamation sont proposés.' : '';

  const [selectedId, setSelectedId] = useState(null);
  const [planning, setPlanning] = useState(false);
  const [reforming, setReforming] = useState(false);
  const reformAction = useAction();

  const maps = useMemo(
    () => ({
      velos: byId(velos),
      types: byId(types),
      stations: byId(stations),
      users: byId(users),
      reps: reparationsByReclamation(reparations),
    }),
    [velos, types, stations, users, reparations]
  );

  const rows = useMemo(
    () =>
      [...reclamations]
        .sort((a, b) => new Date(b.date_reclamation) - new Date(a.date_reclamation))
        .map((r) => ({ ...r, etat: reclamationStatus(r, maps.reps[r.id], maps.velos[r.velo_id]) })),
    [reclamations, maps]
  );
  const selected = rows.find((r) => r.id === selectedId) || rows[0];
  const velo = selected && maps.velos[selected.velo_id];
  const rep = selected && maps.reps[selected.id];
  const label = selected
    ? `${shortCode('REC', selected.id)} · ${objetReclamation(selected.diagnostic)} (${velo?.numero_serie || 'vélo'})`
    : '';

  const columns = [
    { key: 'code', header: 'N°', className: 'whitespace-nowrap font-semibold text-ink', render: (r) => shortCode('REC', r.id) },
    { key: 'objet', header: 'Objet', render: (r) => objetReclamation(r.diagnostic) },
    { key: 'velo', header: 'Vélo', render: (r) => maps.velos[r.velo_id]?.numero_serie || '—' },
    { key: 'date', header: 'Date', render: (r) => formatDate(r.date_reclamation).slice(0, 5) },
    { key: 'etat', header: 'Statut', render: (r) => statusPill(RECLAMATION_STATUTS, r.etat) },
  ];

  const confirmReform = async () => {
    const ok = await reformAction.run(() => velosApi.update(velo.id, { statut: 'RETIRE', station_id: null }));
    if (ok) {
      setReforming(false);
      reload({ silent: true });
    }
  };

  const isTechAuthor = selected ? techniciens.some((t) => t.id === selected.technicien_id) : false;
  const canPlan = selected?.etat === 'A_ETUDIER' || selected?.etat === 'VALIDEE';

  return (
    <>
      <PageHeader title="Réclamations" subtitle="Étudiez les réclamations déposées par les clients et les techniciens et planifiez les réparations." />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:items-start">
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          minWidth={560}
          onRowClick={(r) => setSelectedId(r.id)}
          selectedKey={selected?.id}
          empty={{ title: 'Aucune réclamation', text: 'Les réclamations déposées par les clients et les techniciens apparaîtront ici.' }}
        />

        {!loading && (
          <Card className="p-6">
            {!selected ? (
              <EmptyState icon={MessageSquare} title="Aucune réclamation sélectionnée" />
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-ink">
                      {shortCode('REC', selected.id)} · {objetReclamation(selected.diagnostic)}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">Déposée le {formatDate(selected.date_reclamation)}</p>
                  </div>
                  {statusPill(RECLAMATION_STATUTS, selected.etat)}
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <InfoTile label="Vélo">
                    {velo?.numero_serie || '—'}
                    {velo && maps.types[velo.type_velo_id] ? ` · ${maps.types[velo.type_velo_id].nom}` : ''}
                  </InfoTile>
                  <InfoTile label="Station">{maps.stations[velo?.station_id]?.nom || '—'}</InfoTile>
                  <InfoTile label="Déposée par">
                    {maps.users[selected.technicien_id]?.nom_complet || '—'} · {isTechAuthor ? 'Technicien' : 'Client'}
                  </InfoTile>
                </div>
                <InfoTile label="Diagnostic" className="mt-3">
                  <span className="font-medium">{selected.diagnostic}</span>
                </InfoTile>

                {rep && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm">
                    <span className="text-ink-muted">
                      Réparation · {maps.users[rep.technicien_id]?.nom_complet || 'technicien'} · {formatDate(rep.date_debut || rep.date_creation)}
                    </span>
                    <StatusPill tone={REPARATION_STATUTS[rep.statut]?.tone}>{REPARATION_STATUTS[rep.statut]?.label}</StatusPill>
                  </div>
                )}

                {canPlan && (
                  <div className="mt-5 flex flex-wrap justify-end gap-3">
                    <Button
                      variant="outline"
                      icon={Archive}
                      disabled={!velo || velo.statut === 'LOUE' || velo.statut === 'RETIRE'}
                      onClick={() => {
                        reformAction.reset();
                        setReforming(true);
                      }}
                    >
                      Réformer le vélo
                    </Button>
                    <Button variant="success" icon={Wrench} onClick={() => setPlanning(true)}>
                      Planifier une réparation
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>
        )}
      </div>

      <PlanifierModal
        open={planning}
        onClose={() => setPlanning(false)}
        reclamation={selected}
        label={label}
        techniciens={techniciens}
        techError={techError}
        onSaved={() => {
          setPlanning(false);
          reload({ silent: true });
        }}
      />

      <ConfirmDialog
        open={reforming}
        onClose={() => setReforming(false)}
        title="Réformer ce vélo ?"
        subtitle="Le vélo ne sera plus proposé à la location."
        confirmLabel="Réformer le vélo"
        loading={reformAction.loading}
        error={reformAction.error}
        onConfirm={confirmReform}
      >
        Le vélo {velo?.numero_serie || ''} passe à l’état « Réformé ». Son historique est conservé.
      </ConfirmDialog>
    </>
  );
};
