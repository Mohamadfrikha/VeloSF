import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Checkbox, Field, Input, PasswordInput, Segmented } from '../../components/ui/Form';
import { Notice } from '../../components/ui/Display';
import { utilisateursApi } from '../../services/resources';
import { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { homeRouteFor } from '../../utils/constants';

const COPY = {
  abonne: {
    heading: 'Votre prochain trajet\ncommence ici.',
    text: 'Créez votre compte et préparez vos trajets du quotidien avec Vélo SF.',
  },
  occasionnel: {
    heading: 'Un vélo, une envie,\nc’est parti.',
    text: 'Pour une sortie ou un trajet imprévu, retrouvez le plaisir de rouler en toute liberté.',
  },
};

const STEPS = [
  'Indiquez votre identité et la durée de location.',
  'Payez les frais d’utilisation et le montant de garantie.',
  'Choisissez un vélo disponible et partez.',
  'À l’arrivée, rendez le vélo et la carte : la garantie vous est restituée.',
];

const EMPTY = { prenom: '', nom: '', email: '', telephone: '', cin: '', password: '', confirm: '' };

/** +216 22 123 456 → 22123456 */
const normalizePhone = (v) => v.replace(/\D/g, '').replace(/^216(?=\d{8}$)/, '');

const validate = (f) => {
  const errors = {};
  if (f.prenom.trim().length < 2) errors.prenom = 'Prénom requis';
  if (f.nom.trim().length < 2) errors.nom = 'Nom requis';
  if (!/^\S+@\S+\.\S+$/.test(f.email)) errors.email = 'Adresse email invalide';
  if (f.telephone && normalizePhone(f.telephone).length !== 8) errors.telephone = '8 chiffres attendus';
  if (f.cin && !/^\d{8}$/.test(f.cin)) errors.cin = '8 chiffres attendus';
  if (f.password.length < 8 || !/[a-z]/i.test(f.password) || !/\d/.test(f.password)) {
    errors.password = '8 caractères minimum, dont une lettre et un chiffre';
  }
  if (f.confirm !== f.password) errors.confirm = 'Les mots de passe ne correspondent pas';
  return errors;
};

export const RegisterPage = () => {
  const [params, setParams] = useSearchParams();
  const tab = params.get('type') === 'occasionnel' ? 'occasionnel' : 'abonne';
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    if (!accepted) {
      setError('Veuillez accepter les conditions d’utilisation.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      await utilisateursApi.inscription({
        nom_complet: `${form.prenom.trim()} ${form.nom.trim()}`,
        email: form.email.trim(),
        telephone: form.telephone ? normalizePhone(form.telephone) : null,
        cin: form.cin || null,
        password: form.password,
        type_choisi: 'ABONNEMENT',
      });
    } catch (err) {
      setError(errorMessage(err, 'L’inscription a échoué.'));
      setLoading(false);
      return;
    }

    // Connexion directe avec le compte qui vient d'être créé
    try {
      const session = await login(form.email.trim(), form.password, true);
      navigate(homeRouteFor(session.role), { replace: true });
    } catch {
      navigate('/login', { replace: true, state: { registered: true, email: form.email.trim() } });
    }
  };

  return (
    <AuthLayout heading={COPY[tab].heading} text={COPY[tab].text}>
      <h2 className="text-[32px] font-bold leading-tight text-ink">
        {tab === 'abonne' ? 'Créer un compte' : 'Louer sans abonnement'}
      </h2>
      <p className="mt-2 text-[15px] text-ink-muted">
        {tab === 'abonne'
          ? 'Inscrivez-vous pour commencer à rouler avec Vélo SF.'
          : 'Aucun compte n’est nécessaire pour un trajet ponctuel.'}
      </p>

      <Segmented
        className="mt-6"
        value={tab}
        onChange={(v) => setParams(v === 'occasionnel' ? { type: 'occasionnel' } : {}, { replace: true })}
        options={[
          { value: 'abonne', label: 'Abonné' },
          { value: 'occasionnel', label: 'Occasionnel' },
        ]}
      />

      {tab === 'abonne' ? (
        <form onSubmit={handleSubmit} className="mt-4" noValidate>
          <p className="mb-5 text-[13px] text-ink-muted">Abonné · Pour vos déplacements réguliers.</p>
          {error && <Notice tone="error" className="mb-5">{error}</Notice>}
          <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
            <Field label="Prénom" error={errors.prenom}>
              <Input autoComplete="given-name" value={form.prenom} onChange={set('prenom')} placeholder="Votre prénom" />
            </Field>
            <Field label="Nom" error={errors.nom}>
              <Input autoComplete="family-name" value={form.nom} onChange={set('nom')} placeholder="Votre nom" />
            </Field>
            <Field label="Email" error={errors.email}>
              <Input type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="vous@exemple.tn" />
            </Field>
            <Field label="Téléphone" error={errors.telephone}>
              <Input type="tel" autoComplete="tel" value={form.telephone} onChange={set('telephone')} placeholder="+216 XX XXX XXX" />
            </Field>
            <Field label="N° CIN" error={errors.cin}>
              <Input
                inputMode="numeric"
                maxLength={8}
                value={form.cin}
                onChange={(e) => setForm((f) => ({ ...f, cin: e.target.value.replace(/\D/g, '') }))}
                placeholder="Ex. : 01234567"
              />
            </Field>
            <div className="hidden sm:block" />
            <Field label="Mot de passe" error={errors.password}>
              <PasswordInput autoComplete="new-password" value={form.password} onChange={set('password')} placeholder="Votre mot de passe" className="h-12" />
            </Field>
            <Field label="Confirmer" error={errors.confirm}>
              <PasswordInput autoComplete="new-password" value={form.confirm} onChange={set('confirm')} placeholder="Répétez le mot de passe" className="h-12" />
            </Field>
          </div>

          <p className="mt-4 text-xs text-ink-muted">8 caractères minimum, dont une lettre et un chiffre.</p>
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            Votre carte d’adhésion est créée à la validation de votre compte ; elle sert à louer un vélo en station.
          </p>

          <div className="mt-4">
            <Checkbox id="cgu" checked={accepted} onChange={setAccepted}>
              J’accepte les <strong className="font-semibold">conditions d’utilisation</strong> et la politique de confidentialité.
            </Checkbox>
          </div>

          <Button type="submit" variant="cta" size="lg" block className="mt-6" loading={loading} iconRight={ArrowRight}>
            Créer mon compte abonné
          </Button>
          <p className="mt-5 text-center text-sm text-ink">
            Déjà un compte ?{' '}
            <Link to="/login" className="font-medium underline underline-offset-2">
              Se connecter
            </Link>
          </p>
        </form>
      ) : (
        <div className="mt-4">
          <p className="mb-5 text-[13px] text-ink-muted">
            Occasionnel · Vous obtenez une carte de courte durée directement à la station.
          </p>
          <ol className="space-y-4 rounded-2xl bg-page p-5">
            {STEPS.map((step, i) => (
              <li key={step} className="flex items-start gap-3.5 text-sm text-ink">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
                  {i + 1}
                </span>
                <span className="pt-1">{step}</span>
              </li>
            ))}
          </ol>
          <Button to="/carte-courte-duree" variant="cta" size="lg" block className="mt-5" iconRight={ArrowRight}>
            Demander une carte de courte durée
          </Button>
          <p className="mt-5 text-center text-sm text-ink">
            Vous êtes abonné ?{' '}
            <Link to="/login" className="font-medium hover:underline">
              Se connecter
            </Link>
          </p>
        </div>
      )}
    </AuthLayout>
  );
};
