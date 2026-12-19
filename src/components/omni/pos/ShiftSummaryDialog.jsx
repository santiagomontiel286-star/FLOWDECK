import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { TrendingUp, AlertTriangle, ShoppingBag, DollarSign, CheckCircle2, XCircle, ShoppingCart } from 'lucide-react';

function Row({ label, value, highlight }) {
  return (
    <div className={`flex justify-between items-center py-2.5 border-b border-border last:border-0 ${highlight ? 'font-bold' : ''}`}>
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`text-sm ${highlight ? 'text-foreground text-base' : ''}`}>{value}</span>
    </div>
  );
}

export default function ShiftSummaryDialog({ open, onClose, summary }) {
  if (!summary) return null;

  const {
    shiftDate, openingBalance, closingBalance, expectedBalance,
    totalRevenue, totalCogs, grossMargin, grossMarginPct,
    discrepancy, ticketCount, lowStockAlerts, purchaseOrders, cashSales, salesByMethod,
  } = summary;
  const METHOD_LABELS = { cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia', other: 'Otro' };

  const archeoOk = Math.abs(discrepancy) < 1;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-primary" />
            Reporte Ejecutivo de Cierre · {shiftDate}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Arqueo */}
          <div className="bg-muted/30 rounded-xl p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-3 flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5" /> Arqueo de Caja
            </p>
            <Row label="Fondo inicial" value={`${openingBalance?.toFixed(2)} €`} />
            {cashSales != null && <Row label="Ventas en efectivo" value={`${cashSales.toFixed(2)} €`} />}
            <Row label="Efectivo esperado" value={`${expectedBalance?.toFixed(2)} €`} />
            <Row label="Saldo recuento" value={`${closingBalance?.toFixed(2)} €`} />
            <div className="flex justify-between items-center py-2.5 font-semibold">
              <span className="text-sm">Descuadre</span>
              <div className="flex items-center gap-2">
                {archeoOk
                  ? <CheckCircle2 className="w-4 h-4 text-green-500" />
                  : <XCircle className="w-4 h-4 text-red-500" />}
                <span className={archeoOk ? 'text-green-600' : 'text-red-500'}>
                  {discrepancy > 0 ? '+' : ''}{discrepancy?.toFixed(2)} €
                </span>
              </div>
            </div>
          </div>

          {/* P&L */}
          <div className="bg-muted/30 rounded-xl p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-3 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" /> Cuenta de Resultados del Turno
            </p>
            <Row label={`Tickets procesados`} value={`${ticketCount} tickets`} />
            <Row label="Ingresos brutos" value={`${totalRevenue?.toFixed(2)} €`} />
            {salesByMethod && Object.entries(salesByMethod).map(([m, v]) => (
              <Row key={m} label={`· ${METHOD_LABELS[m] || m}`} value={`${Number(v).toFixed(2)} €`} />
            ))}
            <Row label="Costo mercancía vendida (COGS)" value={`−${totalCogs?.toFixed(2)} €`} />
            <Row
              label={`Margen bruto (${grossMarginPct?.toFixed(1)}%)`}
              value={`${grossMargin?.toFixed(2)} €`}
              highlight
            />
          </div>

          {/* Alertas stock */}
          {lowStockAlerts?.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-red-700 uppercase mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Stock Crítico ({lowStockAlerts.length})
              </p>
              <div className="space-y-1">
                {lowStockAlerts.map((p, i) => (
                  <div key={i} className="flex justify-between text-sm text-red-700">
                    <span>{p.name}</span>
                    <span className="font-semibold">{p.stock} / min {p.min}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Órdenes de compra */}
          {purchaseOrders?.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-blue-700 uppercase mb-2 flex items-center gap-1.5">
                <ShoppingCart className="w-3.5 h-3.5" /> Órdenes de Compra Generadas ({purchaseOrders.length})
              </p>
              <div className="space-y-1">
                {purchaseOrders.map((o, i) => (
                  <div key={i} className="flex justify-between text-sm text-blue-700">
                    <span>{o.product_name}</span>
                    <span className="font-semibold">{o.qty_ordered} uds · {o.total_cost?.toFixed(2)} €</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button onClick={onClose} className="gradient-omni text-white border-0 w-full">Cerrar reporte</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}