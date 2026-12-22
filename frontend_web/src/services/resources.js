import api from '../api/client';

const data = (promise) => promise.then((res) => res.data);

/** CRUD REST standard exposé par chaque routeur FastAPI. */
const resource = (base) => ({
  list: (params) => data(api.get(`${base}/`, { params })),
  get: (id) => data(api.get(`${base}/${id}`)),
  create: (payload) => data(api.post(`${base}/`, payload)),
  update: (id, payload) => data(api.put(`${base}/${id}`, payload)),
  remove: (id) => data(api.delete(`${base}/${id}`)),
});

export const stationsApi = resource('/stations');
export const velosApi = resource('/velos');
export const typesVeloApi = resource('/types-velos');
export const fournisseursApi = resource('/fournisseurs');
export const camionsApi = resource('/camions');
export const itinerairesApi = resource('/itineraires');
export const reclamationsApi = {
  ...resource('/reclamations'),
  mine: () => data(api.get('/reclamations/mes-reclamations')),
};
export const reparationsApi = resource('/reparations');
export const paiementsApi = resource('/paiements');

export const missionsApi = {
  ...resource('/missions'),
  mine: () => data(api.get('/missions/mes-missions')),
  addEtape: (id, payload) => data(api.post(`/missions/${id}/etapes`, payload)),
};

export const locationsApi = {
  ...resource('/locations'),
  mine: () => data(api.get('/locations/mes-locations')),
  retour: (id, stationArriveeId) =>
    data(api.patch(`/locations/${id}/retour`, { station_arrivee_id: stationArriveeId })),
};

export const cartesApi = {
  ...resource('/cartes'),
  mine: () => data(api.get('/cartes/mes-cartes')),
  demanderTemporaire: (payload) =>
    data(api.post('/cartes/temporaire', payload, { skipAuth: true })),
  confirmerPaiement: (sessionId) =>
    data(api.get(`/cartes/temporaire/paiement/${encodeURIComponent(sessionId)}`, { skipAuth: true })),
};

export const utilisateursApi = {
  ...resource('/utilisateurs'),
  me: () => data(api.get('/utilisateurs/me')),
  changePassword: (payload) => data(api.post('/utilisateurs/me/mot-de-passe', payload)),
  techniciens: () => data(api.get('/utilisateurs/techniciens')),
  inscription: (payload) =>
    data(api.post('/utilisateurs/inscription', payload, { skipAuth: true })),
  motDePasseOublie: (email) =>
    data(api.post('/utilisateurs/mot-de-passe-oublie', { email }, { skipAuth: true })),
};

export const techniciensApi = {
  list: () => data(api.get('/utilisateurs/techniciens')),
  get: (id) => data(api.get(`/utilisateurs/techniciens/${id}`)),
  create: (payload) => data(api.post('/utilisateurs/techniciens', payload)),
  update: (id, payload) => data(api.put(`/utilisateurs/techniciens/${id}`, payload)),
  remove: (id) => data(api.delete(`/utilisateurs/techniciens/${id}`)),
};
