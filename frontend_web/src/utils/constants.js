export const ROLES = {
  RESPONSABLE: 'RESPONSABLE',
  TECHNICIEN: 'TECHNICIEN',
  ABONNE: 'ABONNE',
  OCCASIONNEL: 'UTILISATEUR_OCCASIONNEL',
};

export const ROLE_LABELS = {
  RESPONSABLE: 'Responsable',
  TECHNICIEN: 'Technicien',
  ABONNE: 'Abonné',
  UTILISATEUR_OCCASIONNEL: 'Occasionnel',
};

export const HOME_ROUTES = {
  RESPONSABLE: '/responsable',
  TECHNICIEN: '/technicien',
  ABONNE: '/espace/stations',
  UTILISATEUR_OCCASIONNEL: '/espace/stations',
};

export const homeRouteFor = (role) => HOME_ROUTES[role] || '/';

/* Libellés et couleurs de pastille (maquettes : point coloré + texte foncé). */
export const VELO_STATUTS = {
  DISPONIBLE: { label: 'Disponible', tone: 'green' },
  LOUE: { label: 'En location', tone: 'blue' },
  EN_PANNE: { label: 'En panne', tone: 'red' },
  EN_REPARATION: { label: 'En réparation', tone: 'orange' },
  RETIRE: { label: 'Réformé', tone: 'grey' },
};

export const MISSION_STATUTS = {
  EN_ATTENTE: { label: 'Planifié', tone: 'orange' },
  EN_COURS: { label: 'En cours', tone: 'ink' },
  TERMINEE: { label: 'Terminé', tone: 'green' },
  ANNULEE: { label: 'Annulé', tone: 'grey' },
};

export const REPARATION_STATUTS = {
  EN_ATTENTE: { label: 'Planifiée', tone: 'orange' },
  EN_COURS: { label: 'En cours', tone: 'blue' },
  TERMINEE: { label: 'Terminée', tone: 'green' },
  ANNULEE: { label: 'Annulée', tone: 'grey' },
};

export const LOCATION_STATUTS = {
  EN_COURS: { label: 'En cours', tone: 'ink' },
  TERMINEE: { label: 'Terminée', tone: 'green' },
  ANNULEE: { label: 'Annulée', tone: 'grey' },
};

export const CARTE_STATUTS = {
  ACTIVE: { label: 'Active', tone: 'green' },
  EXPIREE: { label: 'Expirée', tone: 'grey' },
  BLOQUEE: { label: 'Bloquée', tone: 'red' },
  RESTITUEE: { label: 'Restituée', tone: 'grey' },
};

export const ETAPE_TYPES = {
  COLLECTE: 'Retirer',
  DEPOT: 'Déposer',
  REPARATION: 'Récupérer pour réparation',
};

export const COULEURS_VELO = [
  { value: 'Noir', hex: '#1f1f1f' },
  { value: 'Blanc', hex: '#e5e7eb' },
  { value: 'Gris', hex: '#6b7280' },
  { value: 'Rouge', hex: '#dc2626' },
  { value: 'Bleu', hex: '#2563eb' },
  { value: 'Vert', hex: '#16a34a' },
  { value: 'Jaune', hex: '#eab308' },
  { value: 'Orange', hex: '#f97316' },
];

export const couleurHex = (nom) =>
  COULEURS_VELO.find((c) => c.value.toLowerCase() === (nom || '').toLowerCase())?.hex || '#adb1bb';

/* Tarifs de la carte de courte durée (maquette : 2 h = 3,000 DT, garantie 50,000 DT). */
export const TARIF_HORAIRE = 1.5;
export const GARANTIE_COURTE_DUREE = 50;
export const DUREES_COURTE_DUREE = [
  { id: '1h', label: '1 h', heures: 1 },
  { id: '2h', label: '2 h', heures: 2 },
  { id: 'jour', label: 'Journée', heures: 24 },
];
