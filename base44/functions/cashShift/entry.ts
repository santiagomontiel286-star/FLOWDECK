// Apertura y cierre de caja calculados en servidor.
// El efectivo esperado = fondo inicial + ventas EN EFECTIVO del turno.
import { fail, getContext, HttpError, localDate, num, ok, readBody, requireManager, round2, text } from "../../shared/context.ts";
import { isLow, totalStock } from "../../shared/stock.ts";

export default async function (req: Request): Promise<Response> {
  try {
    const ctx = await getContext(req);
    const body = await readBody(req);
    const businessId = String(body.business_id || "");
    requireManager(ctx, businessId);
    const svc = ctx.svc;

    if (body.action === "open") {
      const opening = num(body.opening_balance, "fondo inicial", { min: 0 });
      const existing = await svc.entities.CashControl.filter({ business_id: businessId, status: "open" });
      if (existing.length > 0) throw new HttpError(409, "Ya hay una caja abierta. Ciérrala primero.");
      const business = await svc.entities.Business.get(businessId).catch(() => null);
      const record = await svc.entities.CashControl.create({
        business_id: businessId,
        shift_date: localDate(business?.timezone),
        opening_balance: round2(opening),
        status: "open",
        user_email: ctx.email,
        notes: text(body.notes, 1000),
      });
      return ok({ record });
    }

    if (body.action === "close") {
      const closing = num(body.closing_balance, "efectivo contado", { min: 0 });
      const record = await svc.entities.CashControl.get(String(body.id || "")).catch(() => null);
      if (!record || record.business_id !== businessId) throw new HttpError(404, "Caja no encontrada");
      if (record.status !== "open") throw new HttpError(409, "Esta caja ya está cerrada");

      const tickets = await svc.entities.SaleTicket.filter({ cash_control_id: record.id });
      const sum = (list: any[], f: string) => round2(list.reduce((s, t) => s + (Number(t[f]) || 0), 0));
      const totalRevenue = sum(tickets, "total_revenue");
      const totalCogs = sum(tickets, "total_cogs");
      const byMethod: Record<string, number> = {};
      for (const t of tickets) {
        const m = t.payment_method || "cash";
        byMethod[m] = round2((byMethod[m] || 0) + (Number(t.total_revenue) || 0));
      }
      const cashSales = byMethod.cash || 0;
      const expected = round2((Number(record.opening_balance) || 0) + cashSales);
      const discrepancy = round2(closing - expected);
      const notes = [record.notes, text(body.notes, 1000)].filter(Boolean).join("\n");

      await svc.entities.CashControl.update(record.id, {
        closing_balance: round2(closing),
        expected_balance: expected,
        discrepancy,
        status: "closed",
        notes,
      });

      const products = await svc.entities.Product.filter({ business_id: businessId });
      const lowStockAlerts = (products ?? [])
        .filter((p: any) => p.is_active !== false && isLow(p))
        .map((p: any) => ({ name: p.name, stock: totalStock(p), min: Number(p.min_stock) || 0 }));
      const orders = await svc.entities.PurchaseOrder.filter({ business_id: businessId, trigger: "automatico" }, "-created_date", 50);
      const purchaseOrders = (orders ?? []).filter((o: any) => String(o.created_date) >= String(record.created_date));

      return ok({
        summary: {
          shiftDate: record.shift_date,
          openingBalance: Number(record.opening_balance) || 0,
          closingBalance: round2(closing),
          expectedBalance: expected,
          cashSales,
          salesByMethod: byMethod,
          totalRevenue,
          totalCogs,
          grossMargin: round2(totalRevenue - totalCogs),
          grossMarginPct: totalRevenue > 0 ? ((totalRevenue - totalCogs) / totalRevenue) * 100 : 0,
          discrepancy,
          ticketCount: tickets.length,
          lowStockAlerts,
          purchaseOrders,
        },
      });
    }

    throw new HttpError(400, "Acción no válida");
  } catch (e) {
    return fail(e);
  }
}
