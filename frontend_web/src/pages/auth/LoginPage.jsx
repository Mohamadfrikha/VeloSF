import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, CreditCard, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Checkbox, Field, IconInput, PasswordInput } from '../../components/ui/Form';
import { Notice } from '../../components/ui/Display';
import { useAuth } from '../../context/AuthContext';
import { homeRouteFor } from '../../utils/constants';

export const LoginPage = () => {
  const { login, endReason, clearEndReason } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const expired = location.state?.reason === 'expired' || endReason === 'expired';
  const registered = location.state?.registered;

  useEffect(() => () => clearEndReason(), [clearEndReason]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await login(email, password, remember);
      const home = homeRouteFor(session.role);
      const from = location.state?.from;
      const space = home.split('/').slice(0, 2).join('/');
      navigate(from && from.startsWith(space) ? from : home, { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      heading={'Votre flotte de vélos,\nsous contrôle.'}
      text="Suivez la disponibilité des vélos, gérez les stations et les locations en temps réel."
    >
      <h2 className="text-[32px] font-bold leading-tight text-ink">Connexion</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
        Bon retour ! Connectez-vous pour accéder à votre espace de gestion.
      </p>

      <div className="mt-6 space-y-3">
        {expired && !error && (
          <Notice tone="warning">Votre session a expiré. Veuillez vous reconnecter.</Notice>
        )}
        {registered && !error && (
          <Notice tone="success">Votre compte est créé. Connectez-vous pour commencer à rouler.</Notice>
        )}
        {error && <Notice tone="error">{error}</Notice>}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate={false}>
        <Field label="Email">
          <IconInput
            icon={Mail}
            type="text"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@velosf.tn"
          />
        </Field>
        <Field label="Mot de passe">
          <PasswordInput
            icon={Lock}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Votre mot de passe"
          />
        </Field>

        <div className="flex items-center justify-between gap-4">
          <Checkbox id="remember" checked={remember} onChange={setRemember}>
            Se souvenir de moi
          </Checkbox>
          <Link to="/mot-de-passe-oublie" className="text-[13px] font-semibold text-ink hover:underline">
            Mot de passe oublié ?
          </Link>
        </div>

        <Button type="submit" variant="cta" size="lg" block loading={loading} iconRight={ArrowRight}>
          Se connecter
        </Button>
      </form>

      <Button to="/login/carte" variant="secondary" size="lg" block className="mt-7" iconRight={CreditCard}>
        Abonné ? Connexion par carte d’adhésion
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
