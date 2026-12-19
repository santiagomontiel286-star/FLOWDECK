// Pruebas de las funciones de servidor con una base de datos simulada en memoria.
// Ejecutar con: npm run test:functions
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, state, createClientFromRequest } from './mock-sdk.mjs';
const HERE = fileURLToPath(new URL('.', import.meta.url));
const FN = join(HERE, '../../base44/functions');
const OUT = mkdtempSync(join(tmpdir(), 'flowdeck-fn-'));
const cache = {};
async function load(name) {
  if (cache[name]) return cache[name];
  const out = join(OUT, `${name}.mjs`);
  await build({ entryPoints: [`${FN}/${name}/entry.ts`], bundle: true, format: 'esm', platform: 'node', outfile: out,
    plugins: [{ name: 'sdk', setup(b) { b.onResolve({ filter: /^npm:@base44\/sdk$/ }, () => ({ path: join(HERE, 'mock-sdk.mjs'), external: true })); } }] });
  return (cache[name] = (await import(out)).default);
}
async function call(user, name, body = {}) {
  state.user = user;
  const res = await (await load(name))(new Request('http://x', { method: 'POST', body: JSON.stringify(body) }));
  return { status: res.status, body: await res.json() };
}
let fails = 0;
const check = (label, cond, extra) => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${label}${!cond && extra ? ' → ' + JSON.stringify(extra) : ''}`); if (!cond) fails++; };

const U = (email, name) => { db.User ??= []; db.User.push({ id: 'u_' + email, email, full_name: name, role: 'user' }); return { email, full_name: name, role: 'user' }; };
const owner = U('owner@a.com', 'Ana Jefa');
const worker = U('worker@a.com', 'Wil Worker');
const mallory = U('mallory@evil.com', 'Mallory');
const owner2 = U('owner@b.com', 'Bea Otra');

// --- Alta y perfiles
let r = await call(owner, 'ensureProfile');
check('ensureProfile crea perfil trabajador sin negocio', r.status === 200 && r.body.profile.app_role === 'trabajador' && r.body.profile.business_ids.length === 0, r);
r = await call(owner, 'createBusiness', { name: 'Bar Ana' });
const bizA = r.body.business?.id;
check('usuario sin negocio puede crear negocio y queda jefe', r.status === 200 && r.body.profile.app_role === 'jefe' && r.body.profile.primary_business_id === bizA, r);
check('se sincronizan los permisos en User', JSON.stringify(db.User.find(u => u.email === 'owner@a.com').manager_business_ids) === JSON.stringify([bizA]));
await call(owner2, 'ensureProfile');
r = await call(owner2, 'createBusiness', { name: 'Bar Bea' });
const bizB = r.body.business.id;
await call(worker, 'ensureProfile');
await call(mallory, 'ensureProfile');

// --- Equipo
r = await call(owner, 'teamMember', { action: 'save', business_id: bizA, email: 'worker@a.com', app_role: 'trabajador', hourly_rate: '12.5' });
check('jefe añade trabajador', r.status === 200 && r.body.profile.business_ids.includes(bizA), r);
check('trabajador sincronizado (business_ids, sin manager)', (() => { const u = db.User.find(u => u.email === 'worker@a.com'); return u.business_ids.includes(bizA) && u.manager_business_ids.length === 0; })());
r = await call(worker, 'createBusiness', { name: 'Mío' });
check('trabajador con negocio NO puede crear negocios', r.status === 403, r);
r = await call(worker, 'teamMember', { action: 'save', business_id: bizA, email: 'worker@a.com', app_role: 'jefe' });
check('trabajador NO puede auto-ascenderse', r.status === 403, r);
r = await call(mallory, 'teamMember', { action: 'list', business_id: bizA });
check('ajeno NO puede listar equipo de otro negocio', r.status === 403, r);
r = await call(owner, 'teamMember', { action: 'save', business_id: bizA, email: 'owner@b.com', app_role: 'trabajador' });
check('jefe NO puede "robar" al jefe de otro negocio', r.status === 403, r);
r = await call(owner, 'teamMember', { action: 'save', business_id: bizB, email: 'mallory@evil.com' });
check('jefe NO puede gestionar un negocio ajeno', r.status === 403, r);
r = await call(owner, 'teamMember', { action: 'save', business_id: bizA, email: 'owner@a.com', app_role: 'trabajador' });
check('nadie puede cambiar su propio rol', r.status === 200 && r.body.profile.app_role === 'jefe', r);
r = await call(owner, 'teamMember', { action: 'save', business_id: bizA, email: 'nuevo@a.com', app_role: 'manager' });
check('invitar email aún no registrado crea perfil pendiente', r.status === 200 && r.body.profile.user_email === 'nuevo@a.com', r);
const nuevo = U('nuevo@a.com', 'Nuevo');
r = await call(nuevo, 'ensureProfile');
check('el invitado al entrar hereda negocio y rol', r.body.profile.primary_business_id === bizA && r.body.profile.app_role === 'manager', r);
check('al invitado se le sincroniza manager_business_ids', db.User.find(u => u.email === 'nuevo@a.com').manager_business_ids.includes(bizA));
r = await call(nuevo, 'teamMember', { action: 'save', business_id: bizA, email: 'worker@a.com', app_role: 'manager' });
check('manager NO puede nombrar managers', r.status === 403, r);
r = await call(nuevo, 'teamMember', { action: 'remove', business_id: bizA, email: 'owner@a.com' });
check('manager NO puede expulsar al jefe', r.status === 403, r);
r = await call(owner, 'teamMember', { action: 'list', business_id: bizA });
check('listado del equipo', r.status === 200 && r.body.members.length === 3, r.body.members?.map(m => m.user_email));
r = await call(worker, 'ensureProfile');
check('el trabajador no recibe las notas internas', !('notes' in r.body.profile));

// --- Stock
const prod = (await createClientFromRequest().entities.Product.create({ business_id: bizA, name: 'Cerveza', stock_sellado: 10, stock_en_uso: 0, min_stock: 5, max_stock: 20, cost_price: 1, sell_price: 3 }));
const prodB = (await createClientFromRequest().entities.Product.create({ business_id: bizB, name: 'Vino B', stock_sellado: 10, stock_en_uso: 0, min_stock: 1, cost_price: 2, sell_price: 5 }));
r = await call(worker, 'stockOperation', { action: 'entrada', product_id: prod.id, quantity: 2 });
check('trabajador registra entrada', r.status === 200 && r.body.product.stock_sellado === 12, r);
check('al trabajador no se le devuelve el coste', !('cost_price' in r.body.product));
r = await call(worker, 'stockOperation', { action: 'apertura', product_id: prod.id });
check('apertura mueve sellado→en uso', r.body.product.stock_sellado === 11 && r.body.product.stock_en_uso === 1, r);
r = await call(worker, 'stockOperation', { action: 'ajuste', product_id: prod.id, quantity: 999 });
check('trabajador NO puede hacer ajustes', r.status === 403, r);
r = await call(worker, 'stockOperation', { action: 'entrada', product_id: prodB.id, quantity: 5 });
check('NO se puede tocar stock de otro negocio', r.status === 403, r);
r = await call(worker, 'stockOperation', { action: 'entrada', product_id: prod.id, quantity: -5 });
check('cantidades negativas rechazadas', r.status === 400, r);
r = await call(worker, 'stockOperation', { action: 'entrada', product_id: prod.id, quantity: 1.5 });
check('cantidades decimales rechazadas', r.status === 400, r);
const mov = db.StockMovement.at(-1);
check('el movimiento registra quién lo hizo', mov.performed_by === 'worker@a.com');

// --- Caja + TPV
r = await call(owner, 'registerSale', { business_id: bizA, items: [{ product_id: prod.id, qty: 1 }] });
check('no se puede vender sin caja abierta', r.status === 409, r);
r = await call(worker, 'cashShift', { action: 'open', business_id: bizA, opening_balance: 100 });
check('trabajador NO puede abrir caja', r.status === 403, r);
r = await call(owner, 'cashShift', { action: 'open', business_id: bizA, opening_balance: 100 });
const cashId = r.body.record?.id;
check('jefe abre caja', r.status === 200 && r.body.record.status === 'open', r);
r = await call(owner, 'cashShift', { action: 'open', business_id: bizA, opening_balance: 50 });
check('no se puede abrir una segunda caja', r.status === 409, r);
r = await call(owner, 'registerSale', { business_id: bizA, payment_method: 'cash', items: [{ product_id: prod.id, qty: 2, sell_price: 0.01 }] });
check('venta en efectivo: precio tomado del servidor (2×3€=6)', r.status === 200 && r.body.ticket.total_revenue === 6 && r.body.ticket.cash_control_id === cashId, r);
r = await call(owner, 'registerSale', { business_id: bizA, payment_method: 'card', items: [{ product_id: prod.id, qty: 3 }] });
check('venta con tarjeta 9€', r.status === 200 && r.body.ticket.total_revenue === 9, r);
let p = db.Product.find(x => x.id === prod.id);
check('stock descontado primero de en uso (1) y luego sellado', p.stock_en_uso === 0 && p.stock_sellado === 7, p);
r = await call(owner, 'registerSale', { business_id: bizA, items: [{ product_id: prod.id, qty: 100 }] });
check('venta con stock insuficiente rechazada', r.status === 409, r);
r = await call(owner, 'registerSale', { business_id: bizA, items: [{ product_id: prodB.id, qty: 1 }] });
check('no se pueden vender productos de otro negocio', r.status === 404, r);
r = await call(owner, 'registerSale', { business_id: bizA, payment_method: 'cash', items: [{ product_id: prod.id, qty: 3 }] });
p = db.Product.find(x => x.id === prod.id);
check('stock bajo mínimo marca alerta', p.estado_alerta === true && p.stock_sellado === 4, p);
check('se crea alerta activa', db.StockAlert.filter(a => a.product_id === prod.id && a.status === 'activa').length === 1);
check('se crea pedido automático (hasta max 20 → 16)', db.PurchaseOrder?.some(o => o.product_id === prod.id && o.trigger === 'automatico' && o.qty_ordered === 16));
check('se notifica a los managers del bajo stock', db.Notification?.some(n => n.type === 'low_stock' && n.recipient_email === 'owner@a.com'));
check('no se notifica al trabajador', !db.Notification?.some(n => n.type === 'low_stock' && n.recipient_email === 'worker@a.com'));
r = await call(owner, 'cashShift', { action: 'close', business_id: bizA, id: cashId, closing_balance: 115 });
const sm = r.body.summary;
check('cierre: esperado = 100 + efectivo (6+9) = 115; la tarjeta NO cuenta', r.status === 200 && sm.expectedBalance === 115 && sm.discrepancy === 0 && sm.totalRevenue === 24, sm);
r = await call(owner, 'cashShift', { action: 'close', business_id: bizA, id: cashId, closing_balance: 115 });
check('no se puede cerrar dos veces', r.status === 409, r);
r = await call(worker, 'stockOperation', { action: 'entrada', product_id: prod.id, quantity: 10 });
check('reponer stock resuelve la alerta', db.StockAlert.filter(a => a.product_id === prod.id && a.status === 'activa').length === 0 && r.body.product.estado_alerta === false, r);

// --- Fichajes
r = await call(worker, 'clock', { action: 'out' });
check('no se puede fichar salida sin entrada', r.status === 409, r);
r = await call(worker, 'clock', { action: 'in', check_in: '2020-01-01T00:00:00Z' });
check('entrada con hora del servidor (ignora la del cliente)', r.status === 200 && r.body.record.check_in.startsWith(new Date().toISOString().slice(0, 4)), r);
r = await call(worker, 'clock', { action: 'in' });
check('no se puede fichar dos entradas', r.status === 409, r);
r = await call(worker, 'clock', { action: 'out' });
check('salida calcula horas', r.status === 200 && r.body.record.status === 'completado' && typeof r.body.record.total_hours === 'number', r);
r = await call(mallory, 'clock', { action: 'in' });
check('usuario sin negocio no puede fichar', r.status === 409, r);

// --- Expulsión
r = await call(owner, 'teamMember', { action: 'remove', business_id: bizA, email: 'worker@a.com' });
check('jefe quita al trabajador', r.status === 200 && r.body.profile.business_ids.length === 0, r);
check('el trabajador pierde el acceso (User.business_ids vacío)', db.User.find(u => u.email === 'worker@a.com').business_ids.length === 0);
r = await call(worker, 'stockOperation', { action: 'entrada', product_id: prod.id, quantity: 1 });
check('tras la expulsión ya no puede tocar stock', r.status === 403, r);
r = await call(null, 'ensureProfile');
check('sin sesión → 401', r.status === 401, r);

console.log(fails ? `\n${fails} FALLOS` : '\nTodas las pruebas OK');
process.exit(fails ? 1 : 0);
