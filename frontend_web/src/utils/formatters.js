const pad = (n) => String(n).padStart(2, '0');

/** 3,000 DT */
export const formatDT = (amount) =>
  `${Number(amount || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} DT`;

/** 20/10/2026 */
export const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

/** 18/10 08:12 */
export const formatDateTimeShort = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const formatTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** 25 min · 1 h 05 */
export const formatDuration = (start, end) => {
  if (!start) return '—';
  const ms = (end ? new Date(end) : new Date()) - new Date(start);
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${pad(minutes % 60)}`;
};

/** 00:24:18 */
export const formatElapsed = (start, now = Date.now()) => {
  const total = Math.max(0, Math.floor((now - new Date(start)) / 1000));
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
};

/** 74 22 10 33 */
export const formatPhone = (value) =>
  value ? String(value).replace(/(\d{2})(?=\d)/g, '$1 ').trim() : '—';

/** Code lisible à partir d'un index : FR-01, IT-02… */
export const code = (prefix, index, start = 1, width = 2) =>
  `${prefix}-${String(index + start).padStart(width, '0')}`;

/** Code court stable dérivé de l'UUID : OM-3F2A (identique sur tous les écrans). */
export const shortCode = (prefix, id) => `${prefix}-${String(id || '').replace(/-/g, '').slice(-4).toUpperCase()}`;

/** 1 place libre · 4 places libres */
export const placesLibres = (n) => (n > 1 ? `${n} places libres` : `${n} place libre`);

/** Distance en mètres entre deux coordonnées (haversine). */
export const distanceMeters = (a, b) => {
  const R = 6371000;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

export const formatDistance = (m) =>
  m == null ? '' : m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;

/** Premier fragment du diagnostic utilisé comme « objet » d'une réclamation. */
export const objetReclamation = (diagnostic = '') => {
  const tagged = diagnostic.match(/^\[([^\]]+)\]/);
  if (tagged) return tagged[1];
  const first = diagnostic.split(/[.:\n]/)[0].trim();
  return first.length > 48 ? `${first.slice(0, 45)}…` : first;
};

export const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');
export const fromDateInput = (value) => (value ? new Date(`${value}T08:00:00`).toISOString() : null);
