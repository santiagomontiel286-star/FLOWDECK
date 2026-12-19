// Simulación en memoria del SDK de Base44 para probar las funciones.
export const db = {};
export const state = { user: null };
let seq = 0;
const now = () => new Date(Date.now() + seq).toISOString();
const match = (rec, q) => Object.entries(q || {}).every(([k, v]) => {
  const r = rec[k];
  if (Array.isArray(r) && !Array.isArray(v)) return r.includes(v);
  return JSON.stringify(r) === JSON.stringify(v);
});
function entity(name) {
  db[name] ??= [];
  const t = () => db[name];
  const sort = (list, s) => {
    if (!s) return list;
    const desc = s.startsWith('-'); const f = desc ? s.slice(1) : s;
    return [...list].sort((a, b) => String(a[f]).localeCompare(String(b[f])) * (desc ? -1 : 1));
  };
  return {
    async filter(q, s, limit) { return sort(t().filter(r => match(r, q)), s).slice(0, limit ?? 1e9).map(r => ({ ...r })); },
    async list(s, limit) { return sort(t(), s).slice(0, limit ?? 1e9).map(r => ({ ...r })); },
    async get(id) { const r = t().find(r => r.id === id); if (!r) throw new Error('404'); return { ...r }; },
    async create(data) { seq++; const r = { id: `${name}_${seq}`, created_date: now(), ...structuredClone(data) }; t().push(r); return { ...r }; },
    async update(id, data) { const r = t().find(r => r.id === id); if (!r) throw new Error('404'); Object.assign(r, structuredClone(data)); return { ...r }; },
    async delete(id) { db[name] = t().filter(r => r.id !== id); },
  };
}
const entities = new Proxy({}, { get: (_, n) => entity(n) });
export function createClientFromRequest() {
  return {
    auth: { me: async () => state.user },
    asServiceRole: { entities },
    entities,
  };
}
