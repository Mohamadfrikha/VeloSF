import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, CreditCard, Info, Mail, Phone, UserRound, X } from 'lucide-react';
import { ClientShell, ClientTitle } from '../../layouts/ClientLayout';
import { Button } from '../../components/ui/Button';
import { Field, IconInput, PasswordInput, Segmented } from '../../components/ui/Form';
import { Card, Notice } from '../../components/ui/Display';
import { cartesApi } from '../../services/resources';
import { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { DUREES_COURTE_DUREE, GARANTIE_COURTE_DUREE, TARIF_HORAIRE } from '../../utils/constants';
import { formatDT, formatDateTimeShort } from '../../utils/formatters';

const RightIcon = ({ icon: Icon }) => <Icon className="mr-1 h-5 w-5 text-ink-muted" aria-hidden="true" />;

/* Bandeau de notification fixé en haut de l'écran : toujours visible, même si
   le formulaire est défilé. Se ferme seul après quelques secondes. */
const STRIP_TONES = {
  error: { icon: AlertCircle, cls: 'bg-danger text-white' },
  success: { icon: CheckCircle2, cls: 'bg-ink text-white' },
  info: { icon: Info, cls: 'bg-ink text-white' },
};

const NotificationStrip = ({ notification, onClose }) => {
  useEffect(() => {
    if (!notification) return undefined;
    const timer = setTimeout(onClose, notification.tone === 'error' ? 10_000 : 6_000);
    return () => clearTimeout(timer);
  }, [notification, onClose]);

  if (!notification) return null;
  const { icon: Icon, cls } = STRIP_TONES[notification.tone] || STRIP_TONES.info;
  return (
    <div className="fixed inset-x-0 top-0 z-[100] flex justify-center px-4 pt-4">
      <div
        role={notification.tone === 'error' ? 'alert' : 'status'}
        className={`flex w-full max-w-xl items-start gap-3 rounded-xl px-4 py-3 text-sm shadow-lg ${cls}`}
      >
        <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="flex-1 leading-relaxed">{notification.message}</p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-0.5 opacity-80 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          aria-label="Fermer la notification"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

const isPasswordValid = (p) => p.length >= 8 && /[a-z]/i.test(p) && /\d/.test(p);

export const ShortTermCardPage = () => {
  const { user, isAuthenticated } = useAuth();
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState({
    nom_complet: user?.nomComplet || '',
    email: user?.email || '',
    telephone: '',
    cin: '',
    password: '',
    confirm: '',
  });
  const [duree, setDuree] = useState('2h');
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [notification, setNotification] = useState(null);
  const handled = useRef(false);

  const heures = DUREES_COURTE_DUREE.find((d) => d.id === duree).heures;
  const frais = TARIF_HORAIRE * heures;
  const total = frais + GARANTIE_COURTE_DUREE;
  const dureeLabel = DUREES_COURTE_DUREE.find((d) => d.id === duree).label;

  const set = (key, clean = (v) => v) => (e) => setForm((f) => ({ ...f, [key]: clean(e.target.value) }));

  const fail = (message) => {
    setError(message);
    setNotification({ tone: 'error', message });
  };
  const closeNotification = React.useCallback(() => setNotification(null), []);

  // Retour de Stripe Checkout : vérification du paiement puis activation de la carte.
  useEffect(() => {
    if (handled.current) return;
    const sessionId = params.get('session_id');
    const annule = params.get('paiement') === 'annule';
    if (!sessionId && !annule) return;
    handled.current = true;
    setParams({}, { replace: true });

    if (annule) {
      setNotification({
        tone: 'info',
        message: 'Paiement annulé : votre carte n’a pas été activée. Vous pouvez réessayer.',
      });
      return;
    }

    setConfirming(true);
    cartesApi
      .confirmerPaiement(sessionId)
      .then((res) => {
        setResult(res);
        setNotification({ tone: 'success', message: 'Paiement confirmé : votre carte est active.' });
      })
      .catch((err) => fail(errorMessage(err, 'La vérification du paiement a échoué.')))
      .finally(() => setConfirming(false));
  }, [params, setParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotification(null);
    if (form.nom_complet.trim().length < 2) return fail('Veuillez saisir votre nom complet.');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return fail('Adresse email invalide.');
    if (form.telephone && form.telephone.length !== 8) return fail('Le téléphone doit comporter 8 chiffres.');
    if (form.cin && form.cin.length !== 8) return fail('Le numéro de pièce d’identité doit comporter 8 chiffres.');
    if (!isAuthenticated) {
      if (!isPasswordValid(form.password)) {
        return fail('Mot de passe : 8 caractères minimum, dont une lettre et un chiffre.');
      }
      if (form.password !== form.confirm) return fail('Les mots de passe ne correspondent pas.');
    }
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
        password: isAuthenticated ? null : form.password,
      });
      if (res.checkout_url) {
        // Paiement en ligne : redirection vers la page sécurisée Stripe.
        setNotification({ tone: 'info', message: 'Redirection vers la page de paiement sécurisée…' });
        window.location.assign(res.checkout_url);
        return;
      }
      setResult(res);
      setNotification({ tone: 'success', message: 'Votre carte de courte durée a été créée.' });
      setLoading(false);
    } catch (err) {
      fail(errorMessage(err, 'La demande a échoué.'));
      setLoading(false);
    }
  };

  const strip = <NotificationStrip notification={notification} onClose={closeNotification} />;

  if (confirming) {
    return (
      <ClientShell>
        {strip}
        <div className="mx-auto max-w-md">
          <ClientTitle title="Vérification du paiement" subtitle="Merci de patienter quelques secondes…" />
        </div>
      </ClientShell>
    );
  }

  if (result) {
    return (
      <ClientShell>
        {strip}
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
          {!isAuthenticated && (
            <Notice tone="success" className="mt-4">
              Votre compte occasionnel est créé : connectez-vous avec votre email et votre mot de passe pour louer un vélo.
            </Notice>
          )}
          <Button to={isAuthenticated ? '/espace/stations' : '/login'} variant="cta" size="lg" block className="mt-6">
            {isAuthenticated ? 'Trouver une station' : 'Se connecter'}
          </Button>
        </div>
      </ClientShell>
    );
  }

  return (
    <ClientShell>
      {strip}
      <div className="mx-auto max-w-md">
        <ClientTitle
          title="Carte de courte durée"
          subtitle="Pour louer sans abonnement : identité, durée et paiement."
        />
        {error && <Notice tone="error" className="mb-4">{error}</Notice>}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
          {!isAuthenticated && (
            <>
              <Field label="Mot de passe" hint="8 caractères minimum, dont une lettre et un chiffre. Il vous servira à vous connecter.">
                <PasswordInput
                  required
                  autoComplete="new-password"
                  value={form.password}
                  onChange={set('password')}
                  placeholder="Votre mot de passe"
                  className="bg-white"
                />
              </Field>
              <Field label="Confirmer le mot de passe">
                <PasswordInput
                  required
                  autoComplete="new-password"
                  value={form.confirm}
                  onChange={set('confirm')}
                  placeholder="Répétez le mot de passe"
                  className="bg-white"
                />
              </Field>
            </>
          )}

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
          <p className="text-center text-xs text-ink-muted">
            Paiement sécurisé par carte bancaire (Stripe). Sans paiement en ligne, le montant est réglé à la borne.
          </p>
        </form>
      </div>
    </ClientShell>
  );
};
