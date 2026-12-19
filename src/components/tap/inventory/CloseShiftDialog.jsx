/**
 * FLUJO C — Cierre de turno
 * El empleado ingresa el stock real remanente.
 * El sistema calcula consumo = stock_en_uso_previo - real_remanente
 * y limpia stock_en_uso para el siguiente turno.
 */
import { useState } from 'react';
import { callFunction } from '@/api/server';
import { Moon, Loader2, AlertTriangle, Minus, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function CloseShiftDialog({ open, product, onClose, onSaved }) {
  const [realStock, setRealStock] = useState('');
  const [saving, setSaving] = useState(false);

  if (!product) return null;

  const enUso = product.stock_en_uso || 0;
  const sellado = product.stock_sellado || 0;
  const real = Math.max(0, parseInt(realStock) || 0);
  const consumed = Math.max(0, enUso - real);
  const newEnUso = Math.max(0, real); // limpia en_uso con el real
  const newTotal = sellado + newEnUso;
  const estado_alerta = newTotal < (product.min_stock || 0);

  const confirm = async () => {
    if (realStock === '' || real < 0) return;
    setSaving(true);
    try {
      const { product: updated } = await callFunction('stockOperation', {
        action: 'cierre', product_id: product.id, quantity: real,
      });
      if (updated?.estado_alerta) {
        toast.warning(`⚠️ "${product.name}" necesita pedido tras el cierre`);
      } else {
        toast.success(`🌙 Cierre registrado — "${product.name}" · consumo ${consumed} uds`);
      }
      onSaved(updated);
      setRealStock('');
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Moon className="w-4 h-4 text-indigo-500" /> FLUJO C · Cierre de turno
          </DialogTitle>
          <p className="text-sm text-muted-foreground font-medium">{product.name}</p>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-orange-50 rounded-xl px-4 py-3 text-center">
              <p className="text-xs text-orange-500 font-medium mb-1">En Uso (sistema)</p>
              <p className="text-2xl font-space font-bold text-orange-600">{enUso}</p>
            </div>
            <div className="bg-blue-50 rounded-xl px-4 py-3 text-center">
              <p className="text-xs text-blue-500 font-medium mb-1">Sellado</p>
              <p className="text-2xl font-space font-bold text-blue-700">{sellado}</p>
            </div>
          </div>

          {/* Real stock input */}
          <div className="bg-indigo-50 rounded-xl px-4 py-3">
            <label className="text-sm font-semibold text-indigo-700 block mb-2">Stock real al finalizar turno</label>
            <div className="flex items-center gap-2 justify-center">
              <button onClick={() => setRealStock(s => String(Math.max(0, parseInt(s||0)-1)))} className="w-8 h-8 rounded-lg bg-white border flex items-center justify-center"><Minus className="w-3.5 h-3.5" /></button>
              <Input type="number" min="0" value={realStock} onChange={e => setRealStock(e.target.value)} placeholder="0" className="w-20 rounded-xl text-center font-bold text-lg h-10" />
              <button onClick={() => setRealStock(s => String(parseInt(s||0)+1))} className="w-8 h-8 rounded-lg bg-white border flex items-center justify-center"><Plus className="w-3.5 h-3.5" /></button>
            </div>
          </div>

          {/* Calculated diff */}
          {realStock !== '' && (
            <div className="bg-gray-50 rounded-xl px-4 py-3 space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Consumo calculado</span>
                <span className="font-bold text-gray-800">{consumed} uds</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Stock en uso → próximo turno</span>
                <span className="font-bold text-gray-800">{newEnUso} uds</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Total nuevo</span>
                <span className={`font-bold ${estado_alerta ? 'text-red-500' : 'text-emerald-600'}`}>{newTotal} uds</span>
              </div>
            </div>
          )}

          {estado_alerta && realStock !== '' && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              <p className="text-xs text-amber-700 font-medium">El stock total quedará por debajo del mínimo. Se generará alerta de pedido.</p>
            </div>
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="flex-1 rounded-xl" onClick={onClose}>Cancelar</Button>
          <Button className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-700" disabled={realStock === '' || saving} onClick={confirm}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Moon className="w-4 h-4 mr-1" />}
            {saving ? 'Guardando...' : 'Cerrar turno'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}