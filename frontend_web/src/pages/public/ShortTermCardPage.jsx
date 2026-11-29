import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Mail, Phone, UserRound } from 'lucide-react';
import { ClientShell, ClientTitle } from '../../layouts/ClientLayout';
import { Button } from '../../components/ui/Button';
import { Field, IconInput, Segmented } from '../../components/ui/Form';
import { Card, Notice } from '../../components/ui/Display';
import { cartesApi } from '../../services/resources';
import { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { DUREES_COURTE_DUREE, GARANTIE_COURTE_DUREE, TARIF_HORAIRE } from '../../utils/constants';
import { formatDT, formatDateTimeShort } from '../../utils/formatters';

const RightIcon = ({ icon: Icon }) => <Icon className="mr-1 h-5 w-5 text-ink-muted" aria-hidden="true" />;

export const ShortTermCardPage = () => {
  const { user, isAuthenticated } = useAuth();
  const [form, setForm] = useState({
    nom_complet: user?.nomComplet || '',
    email: user?.email || '',
    telephone: '',
    cin: '',
  });
  const [duree, setDuree] = useState('2h');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const heures = DUREES_COURTE_DUREE.find((d) => d.id === duree).heures;
  const frais = TARIF_HORAIRE * heures;
  const total = frais + GARANTIE_COURTE_DUREE;
  const dureeLabel = DUREES_COURTE_DUREE.find((d) => d.id === duree).label;

  const set = (key, clean = (v) => v) => (e) => setForm((f) => ({ ...f, [key]: clean(e.target.value) }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.telephone && form.telephone.length !== 8) return setError('Le téléphone doit comporter 8 chiffres.');
    if (form.cin && form.cin.length !== 8) return setError('Le numéro de pièce d’identité doit comporter 8 chiffres.');
    setLoading(true);
    try {
      const res = await cartesApi.demanderTemporaire({
        nom_complet: form.nom_complet.trim(),
        email: form.email.trim(),
        telephone: form.telephone || null,
        cin: form.cin || null,
        duree_heures: heures,
        montant_frais: frais.toFixed(3),
        montant_garantie: GARANTIE_COURTE_DUREE.toFixed(3),
      });
      setResult(res);
    } catch (err) {
      setError(errorMessage(err, 'La demande a échoué.'));
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <ClientShell>
        <div className="mx-auto max-w-md">
          <ClientTitle title="Votre carte est prête" subtitle="Présentez ce numéro à la borne pour retirer votre vélo." />
          <div className="rounded-2xl bg-ink px-6 py-7 text-center text-white">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand text-ink">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </span>
            <p className="mt-4 text-2xl font-bold tracking-wide">{result.carte.numero_carte}</p>
            <p className="mt-1 text-sm text-white/70">Valable jusqu’au {formatDateTimeShort(result.carte.date_fin)}</p>
          </div>
          <Card className="mt-4 space-y-3 px-5 py-4 text-sm">
            <div className="flex justify-between text-ink-muted">
              <span>Frais d’utilisation</span>
              <span className="font-semibold text-ink">{formatDT(result.frais_location)}</span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>Garantie (restituée au retour)</span>
              <span className="font-semibold text-ink">{formatDT(result.garantie_caution)}</span>
            </div>
            <div className="flex justify-between border-t border-line pt-3 font-semibold text-ink">
              <span>Total</span>
              <span>{formatDT(result.total_paye)}</span>
            </div>
          </Card>
          <Button to={isAuthenticated ? '/espace/stations' : '/'} variant="cta" size="lg" block className="mt-6">
            {isAuthenticated ? 'Trouver une station' : 'Retour à l’accueil'}
          </Button>
        </div>
      </ClientShell>
    );
  }

  return (
    <ClientShell>
      <div className="mx-auto max-w-md">
        <ClientTitle
          title="Carte de courte durée"
          subtitle="Pour louer sans abonnement : identité, durée et paiement."
        />
        {error && <Notice tone="error" className="mb-4">{error}</Notice>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Nom complet">
            <IconInput
              required
              minLength={2}
              autoComplete="name"
              value={form.nom_complet}
              onChange={set('nom_complet')}
              placeholder="Ex. : Ines Mnif"
              className="bg-white"
              trailing={<RightIcon icon={UserRound} />}
            />
          </Field>
          <Field label="Email" hint="Votre reçu et le numéro de carte y sont rattachés.">
            <IconInput
              required
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={set('email')}
              placeholder="vous@exemple.tn"
              className="bg-white"
              trailing={<RightIcon icon={Mail} />}
            />
          </Field>
          <Field label="Téléphone">
            <IconInput
              type="tel"
              inputMode="numeric"
              maxLength={8}
              value={form.telephone}
              onChange={set('telephone', (v) => v.replace(/\D/g, ''))}
              placeholder="Ex. : 22123456"
              className="bg-white"
              trailing={<RightIcon icon={Phone} />}
            />
          </Field>
          <Field label="Numéro de pièce d’identité">
            <IconInput
              inputMode="numeric"
              maxLength={8}
              value={form.cin}
              onChange={set('cin', (v) => v.replace(/\D/g, ''))}
              placeholder="Ex. : 01234567"
              className="bg-white"
              trailing={<RightIcon icon={CreditCard} />}
            />
          </Field>

          <div>
            <p className="mb-2 text-[13px] font-semibold text-ink">Durée de location</p>
            <Segmented
              variant="cards"
              value={duree}
              onChange={setDuree}
              options={DUREES_COURTE_DUREE.map((d) => ({ value: d.id, label: d.label }))}
            />
          </div>

          <Card className="space-y-3 px-5 py-4 text-sm">
            <div className="flex justify-between text-ink-muted">
              <span>Frais d’utilisation ({dureeLabel})</span>
              <span className="font-semibold text-ink">{formatDT(frais)}</span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>Garantie (restituée au retour)</span>
              <span className="font-semibold text-ink">{formatDT(GARANTIE_COURTE_DUREE)}</span>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-[15px] font-semibold text-ink">
              <span>Total à payer</span>
              <span>{formatDT(total)}</span>
            </div>
          </Card>

          <Button type="submit" variant="success" size="lg" block loading={loading}>
            Obtenir la carte · {formatDT(total)}
          </Button>
          <p className="text-center text-xs text-ink-muted">Le montant est réglé à la borne lors du retrait de la carte.</p>
        </form>
      </div>
    </ClientShell>
  );
};
