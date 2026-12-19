// Movimientos de stock validados en servidor.
//  entrada  — suma unidades selladas (cualquier miembro del negocio)
//  apertura — pasa 1 unidad de sellado a en uso (cualquier miembro)
//  cierre   — fija el stock en uso real al cerrar turno (cualquier miembro)
//  salida   — resta unidades selladas (solo jefe/manager)
//  ajuste   — fija el stock sellado a un valor (solo jefe/manager)
import { fail, getContext, HttpError, managerOf, num, ok, readBody, requireManager, requireMember, text } from "../../shared/context.ts";
import { loadProduct, syncStockAlert, totalStock, isLow } from "../../shared/stock.ts";

export default async function (req: Request): Promise<Response> {
  try {
    const ctx = await getContext(req);
    const body = await readBody(req);
    const product = await loadProduct(ctx.svc, body.product_id);
    const action = body.action;
    requireMember(ctx, product.business_id);
    if (action === "salida" || action === "ajuste") requireManager(ctx, product.business_id);

    const sellado = Number(product.stock_sellado) || 0;
    const enUso = Number(product.stock_en_uso) || 0;
    const now = new Date().toISOString();
    const notes = text(body.notes, 500);
    let patch: Record<string, unknown>;
    let movement: Record<string, unknown>;

    switch (action) {
      case "entrada": {
        const qty = num(body.quantity, "cantidad", { min: 1, integer: true });
        patch = { stock_sellado: sellado + qty, last_scanned_at: now, last_scanned_by: ctx.email };
        movement = { type: "entrada", quantity: qty, notes: notes || "Entrada de mercancía" };
        break;
      }
      case "apertura": {
        if (sellado < 1) throw new HttpError(409, "No hay unidades selladas para abrir");
        patch = { stock_sellado: sellado - 1, stock_en_uso: enUso + 1, last_opened_at: now, last_opened_by: ctx.email };
        movement = { type: "ajuste", quantity: 1, notes: notes || "Apertura: sellado → en uso" };
        break;
      }
      case "cierre": {
        const real = num(body.quantity, "stock real", { min: 0, integer: true });
        const consumed = Math.max(0, enUso - real);
        patch = { stock_en_uso: real, last_scanned_at: now, last_scanned_by: ctx.email };
        movement = {
          type: real <= enUso ? "salida" : "ajuste",
          quantity: real <= enUso ? consumed : real - enUso,
          notes: notes || `Cierre de turno · consumo ${consumed} · real ${real}`,
        };
        break;
      }
      case "salida": {
        const qty = num(body.quantity, "cantidad", { min: 1, integer: true });
        if (qty > sellado) throw new HttpError(409, `Solo hay ${sellado} unidades selladas`);
        patch = { stock_sellado: sellado - qty };
        movement = { type: "salida", quantity: qty, notes };
        break;
      }
      case "ajuste": {
        const value = num(body.quantity, "cantidad", { min: 0, integer: true });
        patch = { stock_sellado: value };
        movement = { type: "ajuste", quantity: value - sellado, notes: notes || `Ajuste de inventario a ${value}` };
        break;
      }
      default:
        throw new HttpError(400, "Acción de stock no válida");
    }

    const next = { ...product, ...patch };
    patch.estado_alerta = isLow(next);
    const updated = await ctx.svc.entities.Product.update(product.id, patch);

    await ctx.svc.entities.StockMovement.create({
      business_id: product.business_id,
      product_id: product.id,
      product_name: product.name,
      previous_stock: totalStock(product),
      new_stock: totalStock(next),
      performed_by: ctx.email,
      performed_by_role: ctx.profile?.app_role,
      ...movement,
    });
    await syncStockAlert(ctx.svc, { ...product, ...updated, ...patch });

    const result: Record<string, unknown> = { ...product, ...updated, ...patch };
    if (!managerOf(ctx.profile).includes(product.business_id)) delete result.cost_price;
    return ok({ product: result });
  } catch (e) {
    return fail(e);
  }
}
