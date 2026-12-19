// Utilidades compartidas por las funciones de servidor de Flowdeck.
// Todas las operaciones sensibles (permisos, stock, caja, fichajes) se validan
// aquí, en el servidor, y se escriben con el rol de servicio. El navegador no
// puede saltarse estas comprobaciones.
import { createClientFromRequest } from "npm:@base44/sdk";

export type Role = "jefe" | "manager" | "trabajador";
export const MANAGER_ROLES: Role[] = ["jefe", "manager"];

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const ok = (data: unknown) => Response.json(data ?? {});

export function fail(error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return Response.json({ error: "Error interno del servidor" }, { status: 500 });
}

export const normEmail = (email: unknown) => String(email ?? "").trim().toLowerCase();

export function isManagerRole(role: unknown) {
  return MANAGER_ROLES.includes(role as Role);
}

/** Lee el JSON del cuerpo (vacío => {}). */
export async function readBody(req: Request): Promise<Record<string, any>> {
  try {
    const text = await req.text();
    return text ? JSON.parse(text) : {};
  } catch {
    throw new HttpError(400, "Cuerpo de la petición no válido");
  }
}

/** Número finito o error 400. */
export function num(value: unknown, field: string, { min = -Infinity, integer = false } = {}) {
  const n = typeof value === "string" ? Number(value.replace(",", ".")) : Number(value);
  if (!Number.isFinite(n) || n < min || (integer && !Number.isInteger(n))) {
    throw new HttpError(400, `Valor no válido para ${field}`);
  }
  return n;
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** Texto acotado para evitar registros enormes. */
export function text(value: unknown, max = 500) {
  if (value === undefined || value === null) return "";
  return String(value).slice(0, max);
}

/** Fecha local (yyyy-MM-dd) en la zona horaria del negocio. */
export function localDate(timeZone?: string, date = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timeZone || "Europe/Madrid",
      year: "numeric", month: "2-digit", day: "2-digit",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(date);
  }
}

export interface Context {
  base44: any;
  svc: any;
  user: any;
  email: string;
  profile: any | null;
  isAdmin: boolean;
}

/** Usuario autenticado + su UserProfile (leído con rol de servicio). */
export async function getContext(req: Request): Promise<Context> {
  const base44 = createClientFromRequest(req);
  let user;
  try {
    user = await base44.auth.me();
  } catch {
    user = null;
  }
  if (!user?.email) throw new HttpError(401, "Debes iniciar sesión");
  const svc = base44.asServiceRole;
  const email = normEmail(user.email);
  let profile = await findProfile(svc, email);
  if (!profile && user.email !== email) {
    // Datos antiguos guardados con mayúsculas: se normaliza el email al encontrarlo.
    profile = await findProfile(svc, user.email);
    if (profile) profile = await svc.entities.UserProfile.update(profile.id, { user_email: email });
  }
  return { base44, svc, user, email, profile, isAdmin: user.role === "admin" };
}

export async function findProfile(svc: any, email: string) {
  const list = await svc.entities.UserProfile.filter({ user_email: email });
  if (!list?.length) return null;
  // Si hubiera duplicados, el más antiguo es el canónico.
  return [...list].sort((a, b) => String(a.created_date).localeCompare(String(b.created_date)))[0];
}

export const memberOf = (profile: any) => (profile?.business_ids ?? []) as string[];
export const managerOf = (profile: any) => (isManagerRole(profile?.app_role) ? memberOf(profile) : []);

export function requireMember(ctx: Context, businessId: string) {
  if (!businessId || !memberOf(ctx.profile).includes(businessId)) {
    throw new HttpError(403, "No perteneces a este negocio");
  }
}

export function requireManager(ctx: Context, businessId: string) {
  if (!businessId || !managerOf(ctx.profile).includes(businessId)) {
    throw new HttpError(403, "Solo un jefe o manager de este negocio puede hacer esto");
  }
}

/**
 * Copia la pertenencia a negocios y el rol del perfil a los campos del User,
 * que son los que usan las reglas de acceso (RLS). Esos campos solo los puede
 * escribir el rol de servicio (ver base44/entities/User.jsonc).
 */
export async function syncUserAccess(svc: any, profile: any) {
  if (!profile?.user_email) return;
  const users = await svc.entities.User.filter({ email: profile.user_email });
  const user = users?.[0];
  if (!user) return; // aún no se ha registrado: se sincroniza en su primer acceso
  const desired = {
    business_ids: memberOf(profile),
    manager_business_ids: managerOf(profile),
    app_role: profile.app_role || "trabajador",
  };
  const same =
    JSON.stringify(user.business_ids ?? []) === JSON.stringify(desired.business_ids) &&
    JSON.stringify(user.manager_business_ids ?? []) === JSON.stringify(desired.manager_business_ids) &&
    (user.app_role ?? "") === desired.app_role;
  if (!same) await svc.entities.User.update(user.id, desired);
}

/** Perfil sin los campos internos que el propio trabajador no debe ver. */
export function publicProfile(profile: any) {
  if (!profile) return profile;
  const { notes: _notes, ...rest } = profile;
  return rest;
}
