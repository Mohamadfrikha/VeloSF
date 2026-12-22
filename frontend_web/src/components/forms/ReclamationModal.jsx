import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, ModalActions } from '../ui/Modal';
import { Field, Select, Textarea } from '../ui/Form';
import { Notice } from '../ui/Display';
import { useAction } from '../../hooks/useData';
import { reclamationsApi } from '../../services/resources';
import { composeDiagnostic, GRAVITES, openReclamationVeloIds, TYPES_PROBLEME } from '../../utils/reclamations';

/**
 * Nouvelle réclamation (maquette 09) ou correction du diagnostic.
 * Le type de problème et la gravité sont intégrés au diagnostic enregistré.
 */
export const ReclamationModal = ({
  open,
  onClose,
  technicienId,
  velos,
  stations,
  reclamations = [],
  reparations = [],
  reclamation,
  preset,
  onSaved,
}) => {
  const [form, setForm] = useState({ velo_id: '', station_id: '', type: '', gravite: 'Moyenne', texte: '' });
  const [dupError, setDupError] = useState('');
  const { loading, error, run, reset } = useAction();
  const presetRef = useRef(preset);
  presetRef.current = preset;

  useEffect(() => {
    if (!open) return;
    reset();
    setDupError('');
    if (reclamation) {
      setForm({ velo_id: reclamation.velo_id, station_id: '', type: '', gravite: '', texte: reclamation.diagnostic });
    } else {
      setForm({ velo_id: '', station_id: '', type: '', gravite: 'Moyenne', texte: '', ...presetRef.current });
    }
  }, [open, reclamation, reset]);

  const blockedVeloIds = useMemo(
    () => openReclamationVeloIds(reclamations, reparations, velos),
    [reclamations, reparations, velos]
  );

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const choices = velos.filter(
    (v) => v.statut !== 'RETIRE' && (!form.station_id || v.station_id === form.station_id)
  );
  const selectedBlocked = !reclamation && !!form.velo_id && blockedVeloIds.has(form.velo_id);

  const submit = async (e) => {
    e.preventDefault();
    if (selectedBlocked) {
      setDupError('Une réclamation est déjà en cours pour ce vélo sans réparation terminée.');
      return;
    }
    setDupError('');
    const saved = await run(() =>
      reclamation
        ? reclamationsApi.update(reclamation.id, { diagnostic: form.texte.trim() })
        : reclamationsApi.create({
            velo_id: form.velo_id,
            ...(technicienId ? { technicien_id: technicienId } : {}),
            diagnostic: composeDiagnostic(form),
          })
    );
    if (saved) onSaved(saved);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={reclamation ? 'Modifier la réclamation' : 'Nouvelle réclamation'}
      description={reclamation ? 'Corrigez le diagnostic transmis au responsable.' : 'Décrivez le problème constaté sur le vélo.'}
    >
      <form id="reclamation-form" onSubmit={submit} className="space-y-4">
        {(error || dupError) && <Notice tone="error">{error || dupError}</Notice>}
        {!reclamation && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Vélo" required>
                <Select
                  required
                  value={form.velo_id}
                  onChange={(e) => {
                    const v = velos.find((x) => x.id === e.target.value);
                    setDupError('');
                    setForm((f) => ({ ...f, velo_id: e.target.value, station_id: f.station_id || v?.station_id || '' }));
                  }}
                >
                  <option value="" disabled>
                    Sélectionner un vélo
                  </option>
                  {choices.map((v) => {
                    const blocked = blockedVeloIds.has(v.id);
                    return (
                      <option key={v.id} value={v.id} disabled={blocked}>
                        {v.numero_serie}
                        {blocked ? ' (Réclamation en cours)' : ''}
                      </option>
                    );
                  })}
                </Select>
              </Field>
              <Field label="Station">
                <Select value={form.station_id} onChange={(e) => setForm((f) => ({ ...f, station_id: e.target.value, velo_id: '' }))}>
                  <option value="">Toutes les stations</option>
                  {stations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nom}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Type de problème" required>
                <Select required value={form.type} onChange={set('type')}>
                  <option value="" disabled>
                    Sélectionner un type
                  </option>
                  {TYPES_PROBLEME.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Gravité">
                <Select value={form.gravite} onChange={set('gravite')}>
                  {GRAVITES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </>
        )}
        <Field label="Diagnostic" required>
          <Textarea
            required
            minLength={5}
            maxLength={450}
            value={form.texte}
            onChange={set('texte')}
            placeholder="Décrivez le diagnostic effectué sur le vélo…"
          />
        </Field>
        <ModalActions
          onCancel={onClose}
          form="reclamation-form"
          loading={loading}
          submitLabel={reclamation ? 'Enregistrer' : 'Envoyer la réclamation'}
        />
      </form>
    </Modal>
  );
};
