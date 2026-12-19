// Venta del TPV. El servidor toma precios y costes de la base de datos (el
// navegador solo envía producto + cantidad), comprueba el stock, descuenta
// unidades, registra movimientos, ticket, ingreso y pedidos automáticos.
import { fail, getContext, HttpError, num, ok, readBody, requireManager, round2, text } from "../../shared/context.ts";
import { autoPurchaseOrder, isLow, syncStockAlert, totalStock } from "../../shared/stock.ts";

const METHODS = ["cash", "card", "transfer", "other"];

export default async function (req: Request): Promise<Response> {
  try {
    const ctx = await getContext(req);
    const body = await readBody(req);
    const businessId = String(body.business_id || "");
    requireManager(ctx, businessId);

    const paymentMethod = METHODS.includes(body.payment_method) ? body.payment_method : "cash";
    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) throw new HttpError(400, "Añade al menos un producto");
    if (rawItems.length > 100) throw new HttpError(400, "Demasiadas líneas en el ticket");

    // Agrupa líneas repetidas del mismo producto.
    const qtyById = new Map<string, number>();
    for (const it of rawItems) {
      const id = String(it?.product_id || "");
      const qty = num(it?.qty, "cantidad", { min: 1, integer: true });
      qtyById.set(id, (qtyById.get(id) || 0) + qty);
    }

    // Debe haber una caja abierta: todas las ventas quedan ligadas a un turno.
    const open = await ctx.svc.entities.CashControl.filter({ business_id: businessId, status: "open" });
    const cash = open?.[0];
    if (!cash) throw new HttpError(409, "Abre la caja antes de registrar ventas");

    // Carga y valida todos los productos antes de escribir nada.
    const lines = [];
    for (const [id, qty] of qtyById) {
      const product = await ctx.svc.entities.Product.get(id).catch(() => null);
      if (!product || product.business_id !== businessId) throw new HttpError(404, "Producto no encontrado");
      if (product.is_active === false) throw new HttpError(409, `${product.name} está desactivado`);
      if (totalStock(product) < qty) throw new HttpError(409, `Stock insuficiente: ${product.name} (quedan ${totalStock(product)})`);
      const sell = Number(product.sell_price) || 0;
      const cost = Number(product.cost_price) || 0;
      lines.push({ product, qty, sell, cost });
    }

    const items = lines.map(({ product, qty, sell, cost }) => ({
      product_id: product.id,
      product_name: product.name,
      qty,
      sell_price: sell,
      cost_price: cost,
      cogs: round2(cost * qty),
      subtotal: round2(sell * qty),
    }));
    const totalRevenue = round2(items.reduce((s, i) => s + i.subtotal, 0));
    const totalCogs = round2(items.reduce((s, i) => s + i.cogs, 0));

    const ticket = await ctx.svc.entities.SaleTicket.create({
      business_id: businessId,
      cash_control_id: cash.id,
      items,
      total_revenue: totalRevenue,
      total_cogs: totalCogs,
      gross_margin: round2(totalRevenue - totalCogs),
      payment_method: paymentMethod,
      notes: text(body.notes, 500),
      performed_by: ctx.email,
    });

    const lowStock: string[] = [];
    for (const { product, qty } of lines) {
      // Consume primero lo abierto (en uso) y después lo sellado.
      let enUso = Number(product.stock_en_uso) || 0;
      let sellado = Number(product.stock_sellado) || 0;
      const fromEnUso = Math.min(enUso, qty);
      enUso -= fromEnUso;
      sellado -= qty - fromEnUso;
      const next = { ...product, stock_en_uso: enUso, stock_sellado: sellado };
      const low = isLow(next);
      await ctx.svc.entities.Product.update(product.id, { stock_en_uso: enUso, stock_sellado: sellado, estado_alerta: low });
      await ctx.svc.entities.StockMovement.create({
        business_id: businessId,
        product_id: product.id,
        product_name: product.name,
        type: "salida",
        quantity: qty,
        previous_stock: totalStock(product),
        new_stock: totalStock(next),
        notes: `Venta TPV · ticket ${ticket.id} · ${paymentMethod}`,
        performed_by: ctx.email,
        performed_by_role: ctx.profile?.app_role,
      });
      await syncStockAlert(ctx.svc, next);
      if (low) {
        lowStock.push(product.name);
        await autoPurchaseOrder(ctx.svc, next);
      }
    }

    await ctx.svc.entities.Transaction.create({
      business_id: businessId,
      type: "income",
      amount: totalRevenue,
      description: `Venta TPV · ticket ${ticket.id} · ${items.length} producto(s)`,
      category: "sales",
      payment_method: paymentMethod,
      product_ref: ticket.id,
    });

    return ok({ ticket, low_stock: lowStock });
  } catch (e) {
    return fail(e);
  }
}
