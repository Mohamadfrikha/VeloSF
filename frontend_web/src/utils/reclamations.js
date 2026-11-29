/** Statut d'une réclamation, déduit de sa réparation éventuelle et du vélo. */
export const RECLAMATION_STATUTS = {
  A_ETUDIER: { label: 'À étudier', tone: 'orange' },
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
  if (velo?.statut === 'RETIRE') return 'REFORME';
  return 'A_ETUDIER';
};

export const TYPES_PROBLEME = ['Freins', 'Pneus', 'Chaîne', 'Éclairage', 'Selle', 'Cadre', 'Batterie', 'Autre'];
export const GRAVITES = ['Faible', 'Moyenne', 'Haute'];

/** « [Freins] Le frein arrière ne répond plus. (Gravité : Haute) » */
export const composeDiagnostic = ({ type, gravite, texte }) =>
  `${type ? `[${type}] ` : ''}${texte.trim()}${gravite ? ` (Gravité : ${gravite})` : ''}`;
