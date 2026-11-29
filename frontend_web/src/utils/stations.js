/** État d'une station selon ses vélos (maquette « Gestion stations »). */
export const STATION_ETATS = {
  DISPONIBLE: { label: 'Disponible', tone: 'green' },
  STOCK_FAIBLE: { label: 'Stock faible', tone: 'orange' },
  VIDE: { label: 'Vide', tone: 'red' },
  PLEINE: { label: 'Pleine', tone: 'violet' },
  INACTIVE: { label: 'Inactive', tone: 'grey' },
};

// Seuils relevés sur la maquette : 3/12 → stock faible, 19/20 → pleine.
const LOW_STOCK_RATIO = 0.25;
const FULL_RATIO = 0.9;

/**
 * Pour chaque station : vélos disponibles, vélos présents aux bornes,
 * places libres et état. Un vélo loué n'est plus rattaché à une station ;
 * les vélos réformés n'occupent pas de borne.
 */
export const computeStationStats = (stations = [], velos = []) => {
  const stats = {};
  stations.forEach((s) => {
    const here = velos.filter((v) => v.station_id === s.id && v.statut !== 'RETIRE' && v.statut !== 'LOUE');
    const dispo = here.filter((v) => v.statut === 'DISPONIBLE').length;
    const docked = here.length;
    const libres = Math.max(0, s.capacite - docked);
    let etat = 'DISPONIBLE';
    if (!s.est_active) etat = 'INACTIVE';
    else if (docked >= s.capacite * FULL_RATIO) etat = 'PLEINE';
    else if (dispo === 0) etat = 'VIDE';
    else if (dispo / s.capacite <= LOW_STOCK_RATIO) etat = 'STOCK_FAIBLE';
    stats[s.id] = { dispo, docked, libres, etat, ...STATION_ETATS[etat] };
  });
  return stats;
};

export const isImbalanced = (stat) => ['VIDE', 'PLEINE', 'STOCK_FAIBLE'].includes(stat?.etat);

/** Code lisible stable : stations triées par nom → « Station 01 ». */
export const stationCodes = (stations = []) => {
  const sorted = [...stations].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  return Object.fromEntries(sorted.map((s, i) => [s.id, `Station ${String(i + 1).padStart(2, '0')}`]));
};
