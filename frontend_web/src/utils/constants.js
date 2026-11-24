export const ROLES = {
  RESPONSABLE: 'RESPONSABLE',
  TECHNICIEN: 'TECHNICIEN',
  ABONNE: 'ABONNE',
  OCCASIONNEL: 'UTILISATEUR_OCCASIONNEL',
};

export const ETAT_VELO = {
  DISPONIBLE: 'DISPONIBLE',
  LOUE: 'LOUE',
  EN_PANNE: 'EN_PANNE',
};

export const ETAT_REPARATION = {
  EN_ATTENTE: 'EN_ATTENTE',
  EN_COURS: 'EN_COURS',
  TERMINEE: 'TERMINEE',
};

export const ETAT_MISSION = {
  PLANIFIEE: 'PLANIFIEE',
  EN_COURS: 'EN_COURS',
  TERMINEE: 'TERMINEE',
  ANNULEE: 'ANNULEE',
};

export const BIKE_IMAGES = {
  SPORT: '/images/bike_ebike_sport.png',
  ELECTRIC: '/images/bike_electric_blue.png',
  CITY: '/images/bike_city_green.png',
  CLASSIC: '/images/bike_classic_silver.png',
  DEFAULT: '/images/bike_ebike_sport.png',
};

export const getBikeImage = (velo) => {
  if (!velo) return BIKE_IMAGES.DEFAULT;
  const name = (velo.modele || velo.type_nom || '').toLowerCase();
  if (name.includes('elect') || name.includes('vtt') || name.includes('sport')) {
    return BIKE_IMAGES.SPORT;
  }
  if (name.includes('urbain') || name.includes('bleu')) {
    return BIKE_IMAGES.ELECTRIC;
  }
  if (name.includes('ville') || name.includes('classique') || name.includes('vert')) {
    return BIKE_IMAGES.CITY;
  }
  return BIKE_IMAGES.SPORT;
};
