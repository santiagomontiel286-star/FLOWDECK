// Crea un negocio. Quien lo crea queda como jefe del mismo.
// Pueden crear negocios: usuarios sin negocio (alta de un nuevo cliente),
// jefes (para ampliar su red) y administradores de la app.
import { fail, getContext, HttpError, memberOf, ok, publicProfile, readBody, syncUserAccess, text } from "../../shared/context.ts";

export default async function (req: Request): Promise<Response> {
  try {
    const ctx = await getContext(req);
    const body = await readBody(req);
    const name = text(body.name, 120).trim();
    if (!name) throw new HttpError(400, "El nombre es obligatorio");

    const current = memberOf(ctx.profile);
    const canCreate = ctx.isAdmin || current.length === 0 || ctx.profile?.app_role === "jefe";
    if (!canCreate) throw new HttpError(403, "Solo un jefe puede crear nuevos negocios");

    const business = await ctx.svc.entities.Business.create({
      name,
      industry: text(body.industry, 120),
      address: text(body.address, 250),
      phone: text(body.phone, 40),
      timezone: text(body.timezone, 60) || "Europe/Madrid",
      currency: (text(body.currency, 3) || "EUR").toUpperCase(),
      owner_email: ctx.email,
      network_id: ctx.profile?.primary_business_id
        ? (await ctx.svc.entities.Business.get(ctx.profile.primary_business_id).catch(() => null))?.network_id || ctx.profile.primary_business_id
        : undefined,
      is_active: true,
    });

    const data = {
      business_ids: [...new Set([...current, business.id])],
      primary_business_id: ctx.profile?.primary_business_id || business.id,
      app_role: "jefe",
    };
    const profile = ctx.profile
      ? await ctx.svc.entities.UserProfile.update(ctx.profile.id, data)
      : await ctx.svc.entities.UserProfile.create({
          user_email: ctx.email, full_name: ctx.user.full_name || ctx.email, is_active: true, ...data,
        });
    await syncUserAccess(ctx.svc, profile);
    return ok({ business, profile: publicProfile(profile) });
  } catch (e) {
    return fail(e);
  }
}
