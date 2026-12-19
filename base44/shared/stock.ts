// Lógica de stock común a las funciones de inventario y TPV.
import { HttpError } from "./context.ts";

export const totalStock = (p: any) => (Number(p?.stock_sellado) || 0) + (Number(p?.stock_en_uso) || 0);

/** Regla única de alerta (coincide con la descripción del esquema): total < mínimo. */
export const isLow = (p: any) => totalStock(p) < (Number(p?.min_stock) || 0);

export async function loadProduct(svc: any, productId: string) {
  if (!productId) throw new HttpError(400, "Falta el producto");
  let product;
  try {
    product = await svc.entities.Product.get(productId);
  } catch {
    product = null;
  }
  if (!product) throw new HttpError(404, "Producto no encontrado");
  return product;
}

/**
 * Crea o resuelve la alerta activa del producto según su estado tras el cambio.
 * Devuelve true si se ha creado una alerta nueva.
 */
export async function syncStockAlert(svc: any, product: any) {
  const active = await svc.entities.StockAlert.filter({
    business_id: product.business_id, product_id: product.id, status: "activa",
  });
  if (isLow(product)) {
    if (active.length === 0) {
      await svc.entities.StockAlert.create({
        business_id: product.business_id,
        product_id: product.id,
        product_name: product.name,
        current_stock: totalStock(product),
        min_stock: Number(product.min_stock) || 0,
        status: "activa",
      });
      await notifyManagers(svc, product.business_id, {
        type: "low_stock",
        title: "Stock bajo",
        message: `${product.name}: quedan ${totalStock(product)} (mínimo ${Number(product.min_stock) || 0})`,
        link: "/omni/inventory",
      });
      return true;
    }
    await Promise.all(active.map((a: any) =>
      svc.entities.StockAlert.update(a.id, { current_stock: totalStock(product) })));
    return false;
  }
  if (active.length > 0) {
    const now = new Date().toISOString();
    await Promise.all(active.map((a: any) =>
      svc.entities.StockAlert.update(a.id, { status: "resuelta", resolved_at: now, current_stock: totalStock(product) })));
  }
  return false;
}

/** Notificación interna a los jefes/managers de un negocio. */
export async function notifyManagers(svc: any, businessId: string, n: { type: string; title: string; message: string; link?: string }) {
  try {
    const profiles = await managersOf(svc, businessId);
    const recipients = profiles
      .map((p: any) => p.user_email);
    await Promise.all([...new Set(recipients)].map((email) =>
      svc.entities.Notification.create({ recipient_email: email, ...n, read: false })));
  } catch (e) {
    // Una notificación fallida no debe romper la operación de stock.
    console.error("notifyManagers", e);
  }
}

/** Crea un pedido automático si el producto está bajo mínimo y no hay otro pendiente. */
export async function autoPurchaseOrder(svc: any, product: any) {
  const min = Number(product.min_stock) || 0;
  if (!min || !isLow(product)) return null;
  const target = Number(product.max_stock) || min * 3;
  const qty = Math.ceil(target - totalStock(product));
  if (qty <= 0) return null;
  const pending = await svc.entities.PurchaseOrder.filter({
    business_id: product.business_id, product_id: product.id, status: "pendiente",
  });
  if (pending.length > 0) return null;
  const unitCost = Number(product.cost_price) || 0;
  return svc.entities.PurchaseOrder.create({
    business_id: product.business_id,
    product_id: product.id,
    product_name: product.name,
    supplier: product.supplier || "",
    qty_ordered: qty,
    unit_cost: unitCost,
    total_cost: Math.round(qty * unitCost * 100) / 100,
    status: "pendiente",
    trigger: "automatico",
    notes: `Auto-generado: stock ${totalStock(product)} < mínimo ${min}`,
  });
}

/** Perfiles jefe/manager de un negocio (filtro por campo escalar, fiable en cualquier backend). */
export async function managersOf(svc: any, businessId: string) {
  const [jefes, managers] = await Promise.all([
    svc.entities.UserProfile.filter({ app_role: "jefe" }),
    svc.entities.UserProfile.filter({ app_role: "manager" }),
  ]);
  return [...(jefes ?? []), ...(managers ?? [])]
    .filter((p: any) => p.is_active !== false && (p.business_ids ?? []).includes(businessId));
}
