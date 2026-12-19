import { useCallback, useEffect, useState } from 'react';
import { callFunction } from '@/api/server';

// Estado compartido entre todos los componentes que usan el perfil, para no
// pedirlo varias veces y para que un cambio (p. ej. cambiar de negocio) se vea
// en toda la app a la vez.
let cache = null;        // { user, profile }
let inflight = null;     // Promise en curso
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => fn(cache));
}

/**
 * El perfil lo crea y devuelve el servidor (función ensureProfile), que además
 * sincroniza los permisos del usuario. El navegador nunca crea ni edita los
 * campos de rol o negocios.
 */
export function loadProfile({ force = false } = {}) {
  if (cache && !force) return Promise.resolve(cache);
  if (inflight && !force) return inflight;
  inflight = callFunction('ensureProfile')
    .then((data) => {
      cache = { user: data.user, profile: data.profile };
      emit();
      return cache;
    })
    .finally(() => { inflight = null; });
  return inflight;
}

/** Sustituye el perfil en caché tras una operación del servidor que lo devuelve. */
export function setCachedProfile(profile) {
  if (!profile) return;
  cache = { ...(cache || {}), profile };
  emit();
}

export function clearProfileCache() {
  cache = null;
  emit();
}

export function useUserProfile() {
  const [state, setState] = useState(cache);
  const [loading, setLoading] = useState(!cache);
  const [error, setError] = useState(null);

  useEffect(() => {
    const onChange = (next) => setState(next);
    listeners.add(onChange);
    if (!cache) {
      loadProfile()
        .catch((err) => setError(err))
        .finally(() => setLoading(false));
    }
    return () => listeners.delete(onChange);
  }, []);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      await loadProfile({ force: true });
    } catch (err) {
      setError(err);
    }
  }, []);

  return {
    user: state?.user ?? null,
    profile: state?.profile ?? null,
    loading: loading && !state,
    error,
    refresh,
  };
}
