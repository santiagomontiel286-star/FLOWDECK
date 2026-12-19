import { format } from 'date-fns';

/**
 * Fecha local (yyyy-MM-dd). No usar `toISOString()` para esto: devuelve la
 * fecha en UTC y entre las 00:00 y las 01:00/02:00 en España da el día anterior.
 */
export const localDate = (date = new Date()) => format(date, 'yyyy-MM-dd');

/**
 * Convierte una marca de tiempo del servidor (created_date, check_in...) en Date.
 * Si viene sin zona horaria la tratamos como UTC, que es como la guarda el servidor.
 */
export function parseServerDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  let s = String(value);
  if (/T\d{2}:\d{2}/.test(s) && !/(Z|[+-]\d{2}:?\d{2})$/.test(s)) s += 'Z';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Día local (yyyy-MM-dd) de una marca de tiempo del servidor. */
export function serverLocalDay(value) {
  const d = parseServerDate(value);
  return d ? localDate(d) : '';
}
