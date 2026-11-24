import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  CreditCard,
  User,
  Mail,
  Phone,
  FileText,
  Lock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

export const RegisterPage = () => {
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get('type') || 'ANNUEL';
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    nom_complet: '',
    email: '',
    telephone: '',
    cin: '',
    password: '',
    formule: initialType,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successData, setSuccessData] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      // Calls the FastAPI inscription endpoint (US9)
      const payload = {
        nom_complet: formData.nom_complet,
        email: formData.email,
        telephone: formData.telephone,
        cin: formData.cin,
        type_choisi: formData.formule === 'OCCASIONNEL' ? 'OCCASIONNEL' : 'ABONNEMENT',
      };

      const res = await api.post('/utilisateurs/inscription', payload);
      setSuccessData(res.data);

      // Auto login attempt or redirect to login
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      setErrorMessage(
        err.response?.data?.detail || err.message || 'Échec de la souscription'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between selection:bg-brand-500 selection:text-white">
      {/* Header */}
      <header className="px-8 py-6 flex items-center justify-between border-b border-white/5">
        <Link to="/" className="flex items-center gap-2">
          <img src="/images/logo-white.svg" alt="VéloSF" className="h-9 w-auto" />
        </Link>
        <div className="flex items-center gap-4 text-xs font-bold">
          <span className="text-slate-400">Déjà client abonné ?</span>
          <Link
            to="/login"
            className="text-brand-400 hover:text-brand-300 transition-colors underline"
          >
            Se connecter
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-10 shadow-2xl relative overflow-hidden">
          {/* Glow */}
          <div className="absolute -top-16 -right-16 w-44 h-44 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Heading */}
          <div className="text-center mb-8">
            <div className="w-12 h-12 rounded-2xl bg-brand-500/10 border border-brand-500/20 text-brand-400 flex items-center justify-center mx-auto mb-3">
              <CreditCard className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-black text-white">Souscription Abonnement</h2>
            <p className="text-xs text-slate-400 mt-1">
              Création d'un compte client réservée aux abonnés du réseau VéloSF
            </p>
          </div>

          {/* Success screen */}
          {successData ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-black text-white">
                Félicitations, vous êtes inscrit !
              </h3>
              <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                {successData.message || 'Votre compte et votre carte d\'abonnement ont été créés avec succès.'}
              </p>
              {successData.carte && (
                <div className="p-4 rounded-2xl bg-slate-950 border border-brand-500/30 max-w-sm mx-auto text-left text-xs">
                  <div className="flex items-center justify-between text-brand-400 font-bold mb-1">
                    <span>Carte VéloSF #{successData.carte.id_carte}</span>
                    <span>{successData.carte.type_abonnement}</span>
                  </div>
                  <p className="text-slate-400">
                    Solde initial crédité :{' '}
                    <strong className="text-white">{successData.carte.solde} TND</strong>
                  </p>
                </div>
              )}
              <p className="text-[11px] text-slate-500">
                Redirection automatique vers l'authentification Keycloak...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {errorMessage && (
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Formule selector */}
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                  Formule d'Abonnement Souhaitée
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'ANNUEL', label: 'Annuel', price: '50 TND' },
                    { id: 'MENSUEL', label: 'Mensuel', price: '15 TND' },
                    { id: 'OCCASIONNEL', label: 'Pass 72h', price: '10 TND' },
                  ].map((plan) => (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, formule: plan.id })}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        formData.formule === plan.id
                          ? 'bg-brand-500/15 border-brand-500 text-white shadow-sm shadow-brand-500/20'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <span className="block text-xs font-bold">{plan.label}</span>
                      <span className="block text-sm font-black text-brand-400 mt-1">
                        {plan.price}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Personal Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Nom & Prénom
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="ex: Youssef Ben Amor"
                      value={formData.nom_complet}
                      onChange={(e) =>
                        setFormData({ ...formData, nom_complet: e.target.value })
                      }
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:ring-2 focus:ring-brand-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Email (Gmail)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      placeholder="youssef@gmail.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:ring-2 focus:ring-brand-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Téléphone (8 chiffres)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      pattern="[0-9]{8}"
                      maxLength="8"
                      placeholder="ex: 98123456"
                      value={formData.telephone}
                      onChange={(e) =>
                        setFormData({ ...formData, telephone: e.target.value })
                      }
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:ring-2 focus:ring-brand-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    N° CIN (8 chiffres)
                  </label>
                  <div className="relative">
                    <FileText className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      pattern="[0-9]{8}"
                      maxLength="8"
                      placeholder="ex: 08765432"
                      value={formData.cin}
                      onChange={(e) => setFormData({ ...formData, cin: e.target.value })}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:ring-2 focus:ring-brand-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Mot de Passe Compte
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength="6"
                    placeholder="Minimum 6 caractères"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Création de votre carte d'abonnement...</span>
                    </>
                  ) : (
                    <>
                      <span>Confirmer la Souscription & Créer la Carte</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-slate-600 border-t border-white/5">
        VéloSF • Système d'Abonnement & Enregistrement Sécurisé Sfax
      </footer>
    </div>
  );
};
