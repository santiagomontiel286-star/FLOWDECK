/**
 * FLUJO B — Apertura de unidad
 * Resta 1 de stock_sellado → suma 1 a stock_en_uso
 * Registra fecha/hora de apertura para control de frescura
 */
import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Unlock, Loader2, AlertTriangle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function OpenDialog({ open, product, bid, onClose, onSaved }) {
  const [saving, setSaving] = useState(false);

  if (!product) return null;
  const canOpen = (product.stock_sellado || 0) >= 1;

  const confirm = async () => {
    if (!canOpen) return;
    setSaving(true);
    const nowIso = new Date().toISOString();
    const newSellado = (product.stock_sellado || 0) - 1;
    const newEnUso  = (product.stock_en_uso  || 0) + 1;
    const total = newSellado + newEnUso;
    const estado_alerta = total < (product.min_stock || 0);
    const user = await base44.auth.me();

    await Promise.all([
      base44.entities.Product.update(product.id, {
        stock_sellado: newSellado,
        stock_en_uso: newEnUso,
        estado_alerta,
        last_opened_at: nowIso,
        last_opened_by: user.email,
      }),
      base44.entities.StockMovement.create({
        business_id: bid,
        product_id: product.id,
        product_name: product.name,
        type: 'ajuste',
        quantity: 1,
        previous_stock: product.stock_sellado || 0,
        new_stock: newSellado,
        performed_by: user.email,
        notes: `FLUJO B - Apertura | sellado→en uso | ${format(new Date(nowIso), "dd/MM/yy HH:mm", { locale: es })}`,
      }),
    ]);

    if (estado_alerta) {
      const existing = await base44.entities.StockAlert.filter({ product_id: product.id, status: 'activa' });
      if (existing.length === 0) {
        await base44.entities.StockAlert.create({ business_id: bid, product_id: product.id, product_name: product.name, current_stock: total, min_stock: product.min_stock, status: 'activa' });
      }
    }

    toast.success(`🔓 Apertura registrada — "${product.name}" | Por: ${user.full_name || user.email} | ${format(new Date(nowIso), "HH:mm")}`);
    onSaved({ ...product, stock_sellado: newSellado, stock_en_uso: newEnUso, estado_alerta, last_opened_at: nowIso });
    setSaving(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Unlock className="w-4 h-4 text-blue-500" /> FLUJO B · Apertura de unidad
          </DialogTitle>
          <p className="text-sm text-muted-foreground font-medium">{product.name}</p>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-blue-50 rounded-xl px-4 py-3 text-center">
              <p className="text-xs text-blue-500 font-medium mb-1">Stock Sellado</p>
              <p className="text-2xl font-space font-bold text-blue-700">{product.stock_sellado || 0}</p>
            </div>
            <div className="bg-orange-50 rounded-xl px-4 py-3 text-center">
              <p className="text-xs text-orange-500 font-medium mb-1">En Uso</p>
              <p className="text-2xl font-space font-bold text-orange-600">{product.stock_en_uso || 0}</p>
            </div>
          </div>
          <div className="bg-gray-50 rounded-xl px-4 py-3">
            <p className="text-xs text-gray-500 mb-1">Resultado tras apertura</p>
            <div className="flex justify-between items-center">
              <span className="text-sm text-blue-600 font-medium">Sellado: {(product.stock_sellado || 0) - 1}</span>
              <span className="text-sm text-orange-600 font-medium">En uso: {(product.stock_en_uso || 0) + 1}</span>
            </div>
          </div>
          {!canOpen && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
              <p className="text-xs text-red-700 font-medium">Sin unidades selladas disponibles para abrir.</p>
            </div>
          )}
          <p className="text-xs text-gray-400 text-center">Se registrará fecha/hora de apertura para control de frescura.</p>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="flex-1 rounded-xl" onClick={onClose}>Cancelar</Button>
          <Button className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700" disabled={!canOpen || saving} onClick={confirm}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Unlock className="w-4 h-4 mr-1" />}
            {saving ? 'Registrando...' : 'Confirmar apertura'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}