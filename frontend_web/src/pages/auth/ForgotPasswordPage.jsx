import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Field, IconInput } from '../../components/ui/Form';
import { IconBadge, Notice } from '../../components/ui/Display';
import { utilisateursApi } from '../../services/resources';
import { errorMessage } from '../../api/client';

const RESEND_DELAY = 60;

/**
 * Maquettes 04 et 05. Keycloak envoie un lien de réinitialisation sécurisé
 * (valable 15 min) : l'étape 2 confirme l'envoi au lieu de demander un code.
 */
export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!cooldown) return undefined;
    const id = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  const send = async (address) => {
    setError('');
    setLoading(true);
    try {
      await utilisateursApi.motDePasseOublie(address.trim());
      setSentTo(address.trim());
      setCooldown(RESEND_DELAY);
    } catch (err) {
      setError(errorMessage(err, 'L’envoi a échoué. Réessayez plus tard.'));
    } finally {
      setLoading(false);
    }
  };

  if (sentTo) {
    return (
      <AuthLayout
        heading={'Votre sécurité,\nnotre priorité.'}
        text="Confirmez votre adresse email et gardez le contrôle de votre compte Vélo SF."
      >
        <IconBadge icon={Mail} />
        <h2 className="mt-8 text-[32px] font-bold leading-tight text-ink">Vérifiez votre email</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
          Si un compte correspond à cette adresse, un lien de réinitialisation vient d’être envoyé. Il expire dans 15 minutes.
        </p>
        <p className="mt-6 font-semibold text-ink">{sentTo}</p>
        <button
          type="button"
          onClick={() => setSentTo(null)}
          className="mt-1 text-[13px] text-ink-muted underline underline-offset-2 hover:text-ink"
        >
          Modifier l’adresse email
        </button>

        {error && <Notice tone="error" className="mt-6">{error}</Notice>}

        <Button to="/login" variant="cta" size="lg" block className="mt-8" iconRight={ArrowRight}>
          Retour à la connexion
        </Button>

        <div className="mt-6 text-center text-sm text-ink-muted">
          <p>Vous n’avez pas reçu l’email ? Pensez à vérifier vos courriers indésirables.</p>
          {cooldown > 0 ? (
            <p className="mt-2">Renvoyer le lien dans 00:{String(cooldown).padStart(2, '0')}</p>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={() => send(sentTo)}
              className="mt-2 font-semibold text-ink underline underline-offset-2 disabled:opacity-50"
            >
              Renvoyer le lien
            </button>
          )}
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      heading={'Un oubli ?\nOn vous accompagne.'}
      text="Retrouvez l’accès à votre compte pour reprendre la route avec Vélo SF."
    >
      <IconBadge icon={Lock} />
      <h2 className="mt-8 text-[32px] font-bold leading-tight text-ink">Mot de passe oublié ?</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
        Indiquez l’adresse email associée à votre compte. Nous vous enverrons un lien pour réinitialiser votre mot de passe.
      </p>

      {error && <Notice tone="error" className="mt-6">{error}</Notice>}

      <form
        className="mt-7 space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          send(email);
        }}
      >
        <Field label="Email">
          <IconInput
            icon={Mail}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@velosf.tn"
          />
        </Field>
        <Button type="submit" variant="cta" size="lg" block loading={loading} iconRight={ArrowRight}>
          Envoyer le lien
        </Button>
      </form>

      <p className="mt-6 rounded-xl bg-page px-4 py-3 text-[13px] leading-relaxed text-ink-muted">
        Si un compte correspond à cette adresse, vous recevrez un email. Pensez à vérifier vos courriers indésirables.
      </p>

      <p className="mt-8 text-center">
        <Link to="/login" className="text-sm font-semibold text-ink underline underline-offset-2">
          Retour à la connexion
        </Link>
      </p>
    </AuthLayout>
  );
};
