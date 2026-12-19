import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';

/**
 * Semáforo visual basado en stock total vs mínimo:
 *  🔴 ROJO   — estado_alerta = true (stock_total < min_stock)
 *  🟡 AMARILLO — stock_total <= min_stock * 1.5
 *  🟢 VERDE  — stock OK
 */
export function getStockStatus(p) {
  const total = (p.stock_sellado || 0) + (p.stock_en_uso || 0);
  if (total < (p.min_stock || 0)) return 'danger';
  if (total <= (p.min_stock || 0) * 1.5) return 'warning';
  return 'ok';
}

export default function StockStatusBadge({ product }) {
  const status = getStockStatus(product);

  if (status === 'danger') return (
    <span className="inline-flex items-center gap-1 bg-red-100 text-red-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
      <AlertTriangle className="w-2.5 h-2.5" /> Necesita Pedido
    </span>
  );
  if (status === 'warning') return (
    <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
      <Clock className="w-2.5 h-2.5" /> Stock Bajo
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
      <CheckCircle2 className="w-2.5 h-2.5" /> OK
    </span>
  );
}