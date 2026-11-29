import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CreditCard, Lock, UserRound } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Field, IconInput, PasswordInput } from '../../components/ui/Form';
import { Notice } from '../../components/ui/Display';

/**
 * Maquette 01b. Le backend n'authentifie pas encore par carte + code secret
 * (aucun code n'est stocké) : la page oriente vers la connexion par email
 * au lieu de simuler une authentification.
 */
export const CardLoginPage = () => {
  const [numero, setNumero] = useState('');
  const [code, setCode] = useState('');
  const [submitted, setSubmitted] = useState(false);

  return (
    <AuthLayout
      heading={'Roulez librement\ndans Sfax.'}
      text="Avec votre carte d’adhésion, louez un vélo dans n’importe quelle station VéloSf et déposez-le à la station la plus proche de votre destination."
    >
      <h2 className="text-[32px] font-bold leading-tight text-ink">Connexion abonné</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
        Passez votre carte d’adhésion devant le lecteur de la borne ou saisissez son numéro, puis composez votre code secret.
      </p>

      {submitted && (
        <Notice tone="info" className="mt-6">
          La connexion par carte et code secret se fait aux bornes des stations. Sur le site, connectez-vous avec
          l’email de votre compte abonné : votre carte y est rattachée.
        </Notice>
      )}

      <form
        className="mt-6 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
        }}
      >
        <Field label="Numéro de carte d’adhésion">
          <IconInput
            icon={CreditCard}
            required
            value={numero}
            onChange={(e) => setNumero(e.target.value.toUpperCase())}
            placeholder="CARD-AB-XXXXXX"
          />
        </Field>
        <Field label="Code secret (4 chiffres)">
          <PasswordInput
            icon={Lock}
            required
            inputMode="numeric"
            pattern="[0-9]{4}"
            maxLength={4}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="••••"
          />
        </Field>
        <Button type="submit" variant="cta" size="lg" block iconRight={ArrowRight}>
          Accéder à la location
        </Button>
      </form>

      <Button to="/login" variant="secondary" size="lg" block className="mt-7" iconRight={UserRound}>
        Personnel VéloSf ? Connexion par email
      </Button>

      <p className="mt-8 text-center text-sm text-ink-muted">
        Pas encore de compte ?{' '}
        <Link to="/inscription" className="font-semibold text-ink underline underline-offset-2">
          Créer un compte
        </Link>
      </p>
    </AuthLayout>
  );
};
