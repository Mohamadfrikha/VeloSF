/** Statut d'une réclamation (statut enregistré, réparation éventuelle et état du vélo). */
export const RECLAMATION_STATUTS = {
  A_ETUDIER: { label: 'À étudier', tone: 'orange' },
  VALIDEE: { label: 'Validée', tone: 'blue' },
  EN_REPARATION: { label: 'En réparation', tone: 'ink' },
  RESOLUE: { label: 'Résolue', tone: 'green' },
  REJETEE: { label: 'Rejetée', tone: 'red' },
  REFORME: { label: 'Vélo réformé', tone: 'grey' },
};

/** Dernière réparation liée à chaque réclamation. */
export const reparationsByReclamation = (reparations = []) => {
  const map = {};
  [...reparations]
    .sort((a, b) => new Date(a.date_creation) - new Date(b.date_creation))
    .forEach((r) => {
      map[r.reclamation_id] = r;
    });
  return map;
};

export const reclamationStatus = (reclamation, reparation, velo) => {
  if (reparation) {
    if (reparation.statut === 'TERMINEE') return 'RESOLUE';
    if (reparation.statut === 'ANNULEE') return 'REJETEE';
    return 'EN_REPARATION';
  }
  if (reclamation?.statut === 'REJETEE') return 'REJETEE';
  if (velo?.statut === 'RETIRE') return 'REFORME';
  if (reclamation?.statut === 'VALIDEE') return 'VALIDEE';
  return 'A_ETUDIER';
};

/** Ensemble des IDs de vélos ayant déjà une réclamation ouverte (sans réparation clôturée). */
export const openReclamationVeloIds = (reclamations = [], reparations = [], velos = []) => {
  const closedRecIds = new Set(
    reparations
      .filter((rep) => rep.statut === 'TERMINEE' || rep.statut === 'ANNULEE')
      .map((rep) => rep.reclamation_id)
  );
  const ids = new Set();
  reclamations.forEach((rec) => {
    if (rec.statut !== 'REJETEE' && !closedRecIds.has(rec.id)) {
      ids.add(rec.velo_id);
    }
  });
  velos.forEach((v) => {
    if (v.statut === 'EN_PANNE' || v.statut === 'EN_REPARATION') {
      ids.add(v.id);
    }
  });
  return ids;
};

export const TYPES_PROBLEME = ['Freins', 'Pneus', 'Chaîne', 'Éclairage', 'Selle', 'Cadre', 'Batterie', 'Autre'];
export const GRAVITES = ['Faible', 'Moyenne', 'Haute'];

/** « [Freins] Le frein arrière ne répond plus. (Gravité : Haute) » */
export const composeDiagnostic = ({ type, gravite, texte }) =>
  `${type ? `[${type}] ` : ''}${texte.trim()}${gravite ? ` (Gravité : ${gravite})` : ''}`;
