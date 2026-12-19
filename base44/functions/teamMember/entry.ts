// Gestión del equipo de un negocio. Toda la lógica de permisos vive aquí:
//  - Solo jefes/managers del negocio pueden gestionar su equipo.
//  - Solo un jefe puede asignar los roles jefe/manager o modificar a otro jefe/manager.
//  - No se puede incorporar a alguien que ya pertenece a negocios que tú no gestionas
//    (evita "robar" usuarios de otras empresas o cambiarles el rol).
//  - Nadie puede cambiar su propio rol ni expulsarse a sí mismo.
import {
  fail, findProfile, getContext, HttpError, isManagerRole, managerOf, memberOf, normEmail,
  num, ok, readBody, requireManager, syncUserAccess, text,
} from "../../shared/context.ts";

const ROLES = ["jefe", "manager", "trabajador"];

function assertCanTouch(ctx: any, target: any) {
  if (!target) return;
  const mine = managerOf(ctx.profile);
  const foreign = memberOf(target).filter((id) => !mine.includes(id));
  if (foreign.length > 0) {
    throw new HttpError(403, "Esta persona pertenece a otro negocio que no gestionas");
  }
  if (isManagerRole(target.app_role) && ctx.profile.app_role !== "jefe" && target.user_email !== ctx.email) {
    throw new HttpError(403, "Solo un jefe puede modificar a otro jefe o manager");
  }
}

export default async function (req: Request): Promise<Response> {
  try {
    const ctx = await getContext(req);
    const body = await readBody(req);
    const action = body.action;
    const businessId = String(body.business_id || "");
    requireManager(ctx, businessId);

    if (action === "lookup") {
      const email = normEmail(body.email);
      if (!email) throw new HttpError(400, "Indica un email");
      const target = await findProfile(ctx.svc, email);
      if (!target) return ok({ exists: false, email });
      let assignable = true;
      let reason = "";
      try { assertCanTouch(ctx, target); } catch (e) { assignable = false; reason = (e as Error).message; }
      return ok({
        exists: true,
        email,
        full_name: target.full_name || "",
        already_member: memberOf(target).includes(businessId),
        assignable,
        reason,
      });
    }

    if (action === "save") {
      const email = normEmail(body.email);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Email no válido");
      const target = await findProfile(ctx.svc, email);
      assertCanTouch(ctx, target);

      const isSelf = email === ctx.email;
      let role = ROLES.includes(body.app_role) ? body.app_role : "trabajador";
      if (isSelf) role = ctx.profile.app_role; // nadie cambia su propio rol
      if (!isSelf && role !== "trabajador" && ctx.profile.app_role !== "jefe") {
        throw new HttpError(403, "Solo un jefe puede asignar el rol de jefe o manager");
      }

      const data: Record<string, unknown> = {
        user_email: email,
        full_name: text(body.full_name, 120) || target?.full_name || email,
        phone: text(body.phone, 40),
        app_role: role,
        notes: text(body.notes, 2000),
        business_ids: [...new Set([...memberOf(target), businessId])],
        primary_business_id: target?.primary_business_id && memberOf(target).includes(target.primary_business_id)
          ? target.primary_business_id
          : businessId,
        is_active: true,
      };
      if (body.hourly_rate === "" || body.hourly_rate === null || body.hourly_rate === undefined) {
        data.hourly_rate = null;
      } else {
        data.hourly_rate = num(body.hourly_rate, "coste/hora", { min: 0 });
      }

      const profile = target
        ? await ctx.svc.entities.UserProfile.update(target.id, data)
        : await ctx.svc.entities.UserProfile.create(data);
      await syncUserAccess(ctx.svc, profile);

      if (!target || !memberOf(target).includes(businessId)) {
        await ctx.svc.entities.Notification.create({
          recipient_email: email,
          title: "Te han añadido a un equipo",
          message: `${ctx.user.full_name || ctx.email} te ha añadido a su equipo en Flowdeck.`,
          type: "general",
          read: false,
          link: "/tap",
        }).catch(() => {});
      }
      return ok({ profile });
    }

    if (action === "remove") {
      const email = normEmail(body.email);
      if (email === ctx.email) throw new HttpError(400, "No puedes quitarte a ti mismo del equipo");
      const target = await findProfile(ctx.svc, email);
      if (!target || !memberOf(target).includes(businessId)) throw new HttpError(404, "No es miembro de este negocio");
      if (isManagerRole(target.app_role) && ctx.profile.app_role !== "jefe") {
        throw new HttpError(403, "Solo un jefe puede quitar a un jefe o manager");
      }
      const remaining = memberOf(target).filter((id) => id !== businessId);
      const profile = await ctx.svc.entities.UserProfile.update(target.id, {
        business_ids: remaining,
        primary_business_id: remaining.includes(target.primary_business_id) ? target.primary_business_id : (remaining[0] ?? null),
        app_role: remaining.length ? target.app_role : "trabajador",
      });
      await syncUserAccess(ctx.svc, profile);
      return ok({ profile });
    }

    if (action === "list") {
      // Lista del equipo con todos los campos internos (notas incluidas) para jefes/managers.
      const all = await Promise.all(["jefe", "manager", "trabajador"].map((r) =>
        ctx.svc.entities.UserProfile.filter({ app_role: r })));
      const members = all.flat().filter((p: any) => memberOf(p).includes(businessId));
      return ok({ members });
    }

    throw new HttpError(400, "Acción no válida");
  } catch (e) {
    return fail(e);
  }
}
