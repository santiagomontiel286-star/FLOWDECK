import { base44 } from '@/api/base44Client';

/**
 * Llama a una función de servidor (base44/functions/<name>) y devuelve su JSON.
 * Lanza un Error con el mensaje que devuelve el servidor, listo para mostrar.
 */
export async function callFunction(name, payload = {}) {
  let res;
  try {
    res = await base44.functions.invoke(name, payload);
  } catch (err) {
    const msg = err?.response?.data?.error || err?.data?.error || err?.response?.data?.message || err?.message;
    throw new Error(msg || 'No se pudo completar la operación');
  }
  const data = res && typeof res === 'object' && 'status' in res && 'data' in res ? res.data : res;
  if (data && typeof data === 'object' && data.error) throw new Error(data.error);
  return data;
}

/** Mensaje legible de cualquier error (SDK, red o servidor). */
export function errorMessage(err, fallback = 'Ha ocurrido un error. Inténtalo de nuevo.') {
  return err?.data?.error || err?.data?.message || err?.message || fallback;
}
