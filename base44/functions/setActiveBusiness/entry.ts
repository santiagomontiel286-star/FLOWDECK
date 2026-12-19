// Cambia el negocio activo del usuario (solo entre los suyos).
import { fail, getContext, ok, publicProfile, readBody, requireMember } from "../../shared/context.ts";

export default async function (req: Request): Promise<Response> {
  try {
    const ctx = await getContext(req);
    const { business_id } = await readBody(req);
    requireMember(ctx, business_id);
    const profile = await ctx.svc.entities.UserProfile.update(ctx.profile.id, { primary_business_id: business_id });
    return ok({ profile: publicProfile(profile) });
  } catch (e) {
    return fail(e);
  }
}
