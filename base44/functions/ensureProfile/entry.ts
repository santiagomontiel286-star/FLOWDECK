// Devuelve (y crea si hace falta) el perfil del usuario actual y sincroniza
// sus permisos de acceso. Sustituye a la creación del perfil desde el navegador.
import { fail, getContext, ok, publicProfile, syncUserAccess } from "../../shared/context.ts";

export default async function (req: Request): Promise<Response> {
  try {
    const ctx = await getContext(req);
    let profile = ctx.profile;
    if (!profile) {
      profile = await ctx.svc.entities.UserProfile.create({
        user_email: ctx.email,
        full_name: ctx.user.full_name || ctx.email,
        app_role: "trabajador",
        business_ids: [],
        is_active: true,
      });
    } else {
      const patch: Record<string, unknown> = {};
      if (!profile.full_name) patch.full_name = ctx.user.full_name || ctx.email;
      // Coherencia: el negocio activo debe ser uno de los suyos.
      const ids: string[] = profile.business_ids ?? [];
      if (profile.primary_business_id && !ids.includes(profile.primary_business_id)) {
        patch.primary_business_id = ids[0] ?? null;
      } else if (!profile.primary_business_id && ids.length > 0) {
        patch.primary_business_id = ids[0];
      }
      if (Object.keys(patch).length) {
        profile = await ctx.svc.entities.UserProfile.update(profile.id, patch);
      }
    }
    await syncUserAccess(ctx.svc, profile);
    return ok({ profile: publicProfile(profile), user: { email: ctx.email, full_name: ctx.user.full_name, role: ctx.user.role } });
  } catch (e) {
    return fail(e);
  }
}
