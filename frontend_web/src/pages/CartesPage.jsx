import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/common/Navbar';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { carteService } from '../services/carteService';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate } from '../utils/formatters';
import { CreditCard, Plus, QrCode, Sparkles, RefreshCw, CheckCircle } from 'lucide-react';

export const CartesPage = () => {
  const { isResponsable, isAbonne, isOccasionnel } = useAuth();
  const [cartes, setCartes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Recharge Modal
  const [rechargeCard, setRechargeCard] = useState(null);
  const [rechargeAmount, setRechargeAmount] = useState(10);

  // New Card Modal
  const [isNewCardModalOpen, setIsNewCardModalOpen] = useState(false);
  const [newCardType, setNewCardType] = useState('ANNUEL');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await carteService.getAll();
      setCartes(res || []);
    } catch (err) {
      console.error('Error fetching cards', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRecharge = async () => {
    if (!rechargeCard) return;
    try {
      const newSolde = (rechargeCard.solde || 0) + parseFloat(rechargeAmount);
      await carteService.update(rechargeCard.id_carte, {
        ...rechargeCard,
        solde: newSolde,
      });
      alert(`Solde rechargé de ${formatCurrency(rechargeAmount)} avec succès !`);
      setRechargeCard(null);
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Échec du rechargement'}`);
    }
  };

  const handleCreateCard = async () => {
    try {
      await carteService.create({
        id_utilisateur: 1,
        solde: newCardType === 'TEMPORAIRE' ? 10.0 : 50.0,
        type_abonnement: newCardType,
        date_expiration: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      });
      setIsNewCardModalOpen(false);
      fetchData();
    } catch (err) {
      alert(`Erreur: ${err.userMessage || 'Impossible de créer la carte'}`);
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        title="Cartes & Abonnements VéloSF"
        subtitle="Gestion des cartes d'abonnement NFC et des accès temporaires"
      />

      <div className="p-8 max-w-7xl mx-auto w-full space-y-8">
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">
              Cartes Enregistrées: <strong className="text-brand-600">{cartes.length}</strong>
            </span>
          </div>

          <button
            onClick={() => setIsNewCardModalOpen(true)}
            className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-500/20 transition-all flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Souscrire une Carte</span>
          </button>
        </div>

        {/* Digital Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-full text-center py-20">
              <RefreshCw className="w-8 h-8 text-brand-500 animate-spin mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-500">Chargement des cartes...</p>
            </div>
          ) : cartes.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-slate-100 p-12 text-center">
              <CreditCard className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h4 className="text-base font-bold text-slate-800">Aucune carte trouvée</h4>
              <p className="text-xs text-slate-400 mt-1">Créez votre première carte pour déverrouiller des vélos.</p>
            </div>
          ) : (
            cartes.map((carte) => (
              <div
                key={carte.id_carte}
                className="relative rounded-3xl p-6 bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white shadow-xl hover:shadow-2xl transition-all duration-300 flex flex-col justify-between h-56 overflow-hidden border border-slate-700/50"
              >
                {/* Visual decorative circles */}
                <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-brand-500/10 blur-xl pointer-events-none" />
                <div className="absolute -left-8 -bottom-8 w-32 h-32 rounded-full bg-brand-400/10 blur-xl pointer-events-none" />

                {/* Card Top */}
                <div className="relative z-10 flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-brand-500/20 flex items-center justify-center text-brand-400">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-black tracking-wider uppercase text-brand-400">
                        VéloSF Card
                      </span>
                      <p className="text-[10px] text-slate-400 font-medium">Sfax Urban Transit</p>
                    </div>
                  </div>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-slate-300 border border-white/10">
                    {carte.type_abonnement || 'ABONNÉ'}
                  </span>
                </div>

                {/* Card Middle / Chip */}
                <div className="relative z-10 flex items-center justify-between">
                  <div className="w-10 h-7 rounded-md bg-gradient-to-tr from-amber-400 to-amber-200 shadow-inner border border-amber-300 flex items-center justify-center opacity-90">
                    <div className="w-6 h-4 border border-amber-600/30 rounded-sm" />
                  </div>
                  <QrCode className="w-6 h-6 text-brand-400 opacity-80" />
                </div>

                {/* Card Bottom / Solde */}
                <div className="relative z-10 flex items-end justify-between border-t border-white/10 pt-3">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block font-semibold">
                      Solde Disponible
                    </span>
                    <span className="text-xl font-black text-white tracking-tight">
                      {formatCurrency(carte.solde || 0)}
                    </span>
                  </div>
                  <button
                    onClick={() => setRechargeCard(carte)}
                    className="px-3 py-1.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-slate-900 font-black text-xs transition-colors shadow-md shadow-brand-500/20 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Recharger</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recharge Modal */}
      <Modal
        isOpen={!!rechargeCard}
        onClose={() => setRechargeCard(null)}
        title="Recharger le Solde"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Rechargez votre carte #{rechargeCard?.id_carte} pour continuer à louer des vélos en toute sérénité.
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Montant à créditer
            </label>
            <div className="grid grid-cols-3 gap-2.5 mb-3">
              {[5, 10, 20].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setRechargeAmount(amt)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                    rechargeAmount === amt
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  +{amt} TND
                </button>
              ))}
            </div>
            <input
              type="number"
              min="1"
              value={rechargeAmount}
              onChange={(e) => setRechargeAmount(parseFloat(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setRechargeCard(null)}
              className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleRecharge}
              className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-md shadow-brand-500/20"
            >
              Confirmer le rechargement
            </button>
          </div>
        </div>
      </Modal>

      {/* New Card Modal */}
      <Modal
        isOpen={isNewCardModalOpen}
        onClose={() => setIsNewCardModalOpen(false)}
        title="Souscrire une Nouvelle Carte"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Formule d'Abonnement
            </label>
            <div className="space-y-2">
              <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="type"
                  value="ANNUEL"
                  checked={newCardType === 'ANNUEL'}
                  onChange={(e) => setNewCardType(e.target.value)}
                  className="text-brand-600 focus:ring-brand-500"
                />
                <div>
                  <p className="text-xs font-bold text-slate-800">Abonnement Annuel Sfax</p>
                  <p className="text-[11px] text-slate-400">Accès illimité, 30 premières minutes offertes, solde initial 50 TND</p>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="type"
                  value="MENSUEL"
                  checked={newCardType === 'MENSUEL'}
                  onChange={(e) => setNewCardType(e.target.value)}
                  className="text-brand-600 focus:ring-brand-500"
                />
                <div>
                  <p className="text-xs font-bold text-slate-800">Pass Mensuel</p>
                  <p className="text-[11px] text-slate-400">Idéal pour les étudiants et actifs</p>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="type"
                  value="TEMPORAIRE"
                  checked={newCardType === 'TEMPORAIRE'}
                  onChange={(e) => setNewCardType(e.target.value)}
                  className="text-brand-600 focus:ring-brand-500"
                />
                <div>
                  <p className="text-xs font-bold text-slate-800">Carte Temporaire (Utilisateur Occasionnel)</p>
                  <p className="text-[11px] text-slate-400">Valable 24h/72h avec solde de base de 10 TND</p>
                </div>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsNewCardModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleCreateCard}
              className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-md shadow-brand-500/20"
            >
              Créer la Carte
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
