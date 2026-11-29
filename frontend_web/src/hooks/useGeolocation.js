import { useEffect, useState } from 'react';

/** Position de l'utilisateur (si autorisée) pour trier les stations proches. */
export const useGeolocation = () => {
  const [position, setPosition] = useState(null);
  useEffect(() => {
    if (!('geolocation' in navigator)) return undefined;
    let active = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => active && setPosition({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => {},
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
    return () => {
      active = false;
    };
  }, []);
  return position;
};
