import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../api/client';

/**
 * Charge des données asynchrones. Une session expirée n'est pas affichée
 * comme une erreur : la redirection vers /login est gérée par les gardes.
 */
export const useData = (loader, deps = []) => {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const mounted = useRef(true);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await loaderRef.current();
      if (mounted.current) setState({ data, loading: false, error: null });
      return data;
    } catch (err) {
      if (!mounted.current || err?.code === 'SESSION_EXPIRED') return null;
      setState((s) => ({ ...s, loading: false, error: errorMessage(err) }));
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    mounted.current = true;
    load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater }));
  }, []);

  return { ...state, reload: load, setData };
};

/** Indexe une liste par identifiant. */
export const byId = (list = []) => Object.fromEntries((list || []).map((item) => [item.id, item]));

/** Exécute une action (création, mise à jour…) avec état de chargement et message d'erreur. */
export const useAction = () => {
  const [state, setState] = useState({ loading: false, error: '' });
  const run = useCallback(async (fn) => {
    setState({ loading: true, error: '' });
    try {
      const result = await fn();
      setState({ loading: false, error: '' });
      return result ?? true;
    } catch (err) {
      setState({ loading: false, error: err?.code === 'SESSION_EXPIRED' ? '' : errorMessage(err) });
      return undefined;
    }
  }, []);
  const reset = useCallback(() => setState({ loading: false, error: '' }), []);
  return { ...state, run, reset };
};
