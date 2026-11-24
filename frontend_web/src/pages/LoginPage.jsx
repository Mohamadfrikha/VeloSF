import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { keycloakAuthService } from '../services/keycloakAuthService';
import { Modal } from '../components/common/Modal';
import {
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  KeyRound,
  Mail,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';

export const LoginPage = () => {
  const { login, getHomeRoute } = useAuth();
  const navigate = useNavigate();

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Forgot password modal state
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [forgotStep, setForgotStep] = useState(1); // 1: Email, 2: Code & New Password, 3: Success
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [sentCodeNotice, setSentCodeNotice] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      // Dynamic Keycloak OpenID Connect authentication
      const session = await login(username, password);
      // Redirect to the user's dedicated portal according to their role
      const targetRoute = getHomeRoute(session.role);
      navigate(targetRoute, { replace: true });
    } catch (err) {
      setErrorMessage(err.message || 'Échec de connexion Keycloak');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 1: Send verification code to Gmail
  const handleRequestResetCode = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotLoading(true);

    try {
      const res = await keycloakAuthService.requestPasswordReset(forgotEmail);
      setSentCodeNotice(
        `Code de sécurité envoyé avec succès sur votre Gmail ! (Code test pour évaluation : ${res.code})`
      );
      setForgotStep(2);
    } catch (err) {
      setForgotError(err.message || 'Impossible d\'envoyer le code');
    } finally {
      setForgotLoading(false);
    }
  };

  // Step 2: Verify code and update password
  const handleVerifyAndReset = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotLoading(true);

    try {
      await keycloakAuthService.verifyCodeAndResetPassword(
        forgotEmail,
        verificationCode,
        newPassword
      );
      setForgotStep(3);
    } catch (err) {
      setForgotError(err.message || 'Code invalide ou expiré');
    } finally {
      setForgotLoading(false);
    }
  };

  const fillQuickCredentials = (u, p) => {
    setUsername(u);
    setPassword(p);
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between selection:bg-brand-500 selection:text-white">
      {/* Header */}
      <header className="px-8 py-6 flex items-center justify-between border-b border-white/5">
        <Link to="/" className="flex items-center gap-2">
          <img src="/images/logo-white.svg" alt="VéloSF" className="h-9 w-auto" />
        </Link>
        <Link
          to="/"
          className="text-xs font-bold text-slate-400 hover:text-white transition-colors"
        >
          Retour à l'accueil
        </Link>
      </header>

      {/* Main Login Card */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
          {/* Decorative glow */}
          <div className="absolute -top-12 -right-12 w-36 h-36 bg-brand-500/10 rounded-full blur-2xl pointer-events-none" />

          {/* Heading */}
          <div className="text-center mb-8">
            <div className="w-12 h-12 rounded-2xl bg-brand-500/10 border border-brand-500/20 text-brand-400 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-black text-white">Espace Connexion</h2>
            <p className="text-xs text-slate-400 mt-1 font-medium">
              Authentification sécurisée via le serveur Keycloak Sfax
            </p>
          </div>

          {/* Error alert */}
          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Nom d'utilisateur ou Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="ex: ahmed.responsable"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Mot de passe
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotStep(1);
                    setForgotError('');
                    setSentCodeNotice('');
                    setIsForgotModalOpen(true);
                  }}
                  className="text-xs text-brand-400 hover:text-brand-300 font-bold transition-colors"
                >
                  Mot de passe oublié ?
                </button>
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Vérification Keycloak en cours...</span>
                </>
              ) : (
                <>
                  <span>Se Connecter</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Credential Hints for Testing Roles */}
          <div className="mt-6 pt-5 border-t border-slate-800">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2.5 text-center">
              Comptes Keycloak enregistrés pour les tests :
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillQuickCredentials('ahmed.responsable', 'responsable')}
                className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 font-semibold transition-all text-center"
              >
                <span className="block text-brand-400 font-bold">Responsable</span>
                <span className="text-[9px] text-slate-400">ahmed / responsable</span>
              </button>

              <button
                type="button"
                onClick={() => fillQuickCredentials('mohamed_technicien', 'technicien')}
                className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 font-semibold transition-all text-center"
              >
                <span className="block text-indigo-400 font-bold">Technicien</span>
                <span className="text-[9px] text-slate-400">mohamed / technicien</span>
              </button>

              <button
                type="button"
                onClick={() => fillQuickCredentials('ali_client', 'client')}
                className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 font-semibold transition-all text-center"
              >
                <span className="block text-emerald-400 font-bold">Abonné</span>
                <span className="text-[9px] text-slate-400">ali / client</span>
              </button>
            </div>
          </div>

          {/* Strict Subscription Account Creation link */}
          <div className="mt-6 text-center text-xs text-slate-400">
            Pas encore de compte ?{' '}
            <Link
              to="/register"
              className="text-brand-400 hover:text-brand-300 font-bold ml-1 transition-colors underline"
            >
              Souscrire un abonnement
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-slate-600 border-t border-white/5">
        Système VéloSF Sfax • Serveur d'authentification Keycloak OIDC
      </footer>

      {/* Mot de passe oublié (Forgot Password with Gmail Verification) Modal */}
      <Modal
        isOpen={isForgotModalOpen}
        onClose={() => setIsForgotModalOpen(false)}
        title="Réinitialisation du Mot de Passe"
      >
        {forgotStep === 1 && (
          <form onSubmit={handleRequestResetCode} className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Saisissez l'adresse <strong>Gmail</strong> associée à votre compte VéloSF. Vous recevrez un code de sécurité à 6 chiffres pour réinitialiser votre mot de passe.
            </p>

            {forgotError && (
              <div className="p-3 bg-rose-50 text-rose-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{forgotError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Adresse Email / Gmail
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="votre.nom@gmail.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsForgotModalOpen(false)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={forgotLoading}
                className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-md shadow-brand-500/20"
              >
                {forgotLoading ? 'Envoi...' : 'Envoyer le Code sur Gmail'}
              </button>
            </div>
          </form>
        )}

        {forgotStep === 2 && (
          <form onSubmit={handleVerifyAndReset} className="space-y-4">
            {sentCodeNotice && (
              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-medium border border-emerald-200">
                {sentCodeNotice}
              </div>
            )}

            {forgotError && (
              <div className="p-3 bg-rose-50 text-rose-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{forgotError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Code de Sécurité (6 chiffres)
              </label>
              <input
                type="text"
                required
                maxLength="6"
                placeholder="ex: 123456"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                className="w-full text-center tracking-widest text-lg font-black py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Nouveau Mot de Passe
              </label>
              <input
                type="password"
                required
                minLength="6"
                placeholder="Minimum 6 caractères"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setForgotStep(1)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold"
              >
                Retour
              </button>
              <button
                type="submit"
                disabled={forgotLoading}
                className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-md shadow-brand-500/20"
              >
                {forgotLoading ? 'Validation...' : 'Valider le Nouveau Mot de Passe'}
              </button>
            </div>
          </form>
        )}

        {forgotStep === 3 && (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h4 className="text-base font-bold text-slate-800">
              Mot de passe mis à jour avec succès !
            </h4>
            <p className="text-xs text-slate-500">
              Vous pouvez à présent vous connecter avec votre nouveau mot de passe.
            </p>
            <button
              onClick={() => setIsForgotModalOpen(false)}
              className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-bold text-xs shadow-md shadow-brand-500/20"
            >
              Fermer et se connecter
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};
