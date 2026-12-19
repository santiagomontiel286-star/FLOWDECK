// Fichaje de entrada/salida con la hora del servidor (no la del móvil).
import { fail, getContext, HttpError, localDate, ok, readBody, requireMember, round2, text } from "../../shared/context.ts";

export default async function (req: Request): Promise<Response> {
  try {
    const ctx = await getContext(req);
    const body = await readBody(req);
    const svc = ctx.svc;
    const active = await svc.entities.TimeRecord.filter({ employee_email: ctx.email, status: "activo" });

    if (body.action === "in") {
      const businessId = ctx.profile?.primary_business_id;
      if (!businessId) throw new HttpError(409, "Sin negocio asignado. Contacta con tu responsable.");
      requireMember(ctx, businessId);
      if (active.length > 0) throw new HttpError(409, "Ya tienes una entrada abierta. Registra la salida primero.");
      const business = await svc.entities.Business.get(businessId).catch(() => null);
      const now = new Date();
      const record = await svc.entities.TimeRecord.create({
        business_id: businessId,
        employee_email: ctx.email,
        employee_name: ctx.profile?.full_name || ctx.user.full_name || ctx.email,
        date: localDate(business?.timezone, now),
        check_in: now.toISOString(),
        status: "activo",
        location_check_in: text(body.location, 200),
      });
      return ok({ record });
    }

    if (body.action === "out") {
      const record = active.sort((a: any, b: any) => String(b.check_in).localeCompare(String(a.check_in)))[0];
      if (!record) throw new HttpError(409, "No tienes ninguna entrada abierta");
      const now = new Date();
      const hours = round2(Math.max(0, now.getTime() - new Date(record.check_in).getTime()) / 3600000);
      const updated = await svc.entities.TimeRecord.update(record.id, {
        check_out: now.toISOString(),
        total_hours: hours,
        status: "completado",
        location_check_out: text(body.location, 200),
      });
      return ok({ record: { ...record, ...updated, check_out: now.toISOString(), total_hours: hours, status: "completado" } });
    }

    throw new HttpError(400, "Acción no válida");
  } catch (e) {
    return fail(e);
  }
}
