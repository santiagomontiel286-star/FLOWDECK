import { useState } from 'react';
import { callFunction } from '@/api/server';
import { X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function StockAdjustModal({ product, onClose, onSaved }) {
  const [type, setType] = useState('entrada');
  const [qty, setQty] = useState(1);
  const qtyNum = Math.max(0, Math.floor(Number(qty)) || 0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const currentTotal = (product.stock_sellado || 0) + (product.stock_en_uso || 0);

  // Adjustments apply to stock_sellado by default
  const newSellado = type === 'entrada'
    ? (product.stock_sellado || 0) + qtyNum
    : type === 'salida'
      ? Math.max(0, (product.stock_sellado || 0) - qtyNum)
      : qtyNum; // ajuste = fija el stock sellado
  const newTotal = newSellado + (product.stock_en_uso || 0);

  const handleSave = async () => {
    const quantity = Math.floor(Number(qty));
    if (!Number.isFinite(quantity) || quantity < 0 || (type !== 'ajuste' && quantity < 1)) {
      return toast.error('Indica una cantidad válida');
    }
    if (type === 'salida' && quantity > (product.stock_sellado || 0)) {
      return toast.error(`Solo hay ${product.stock_sellado || 0} unidades selladas`);
    }
    setSaving(true);
    try {
      await callFunction('stockOperation', { action: type, product_id: product.id, quantity, notes });
      toast.success(`Stock ajustado: ${currentTotal} → ${newTotal}`);
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-[#E8E8E5]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F0F0ED]">
          <h2 className="font-space font-semibold text-[#0A0A0A] text-base">Ajustar stock</h2>
          <button onClick={onClose} className="text-[#ABABAB] hover:text-[#0A0A0A] transition-colors rounded-lg p-1 hover:bg-[#F7F7F5]"><X className="w-4 h-4" /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="bg-[#F7F7F5] rounded-xl p-3 text-sm text-[#0A0A0A] border border-[#E8E8E5]">
            <span className="font-medium">{product.name}</span>
            <span className="text-[#6B6B6B] ml-2">· Stock actual: <span className="font-bold text-[#0A0A0A]">{currentTotal}</span> {product.unit || 'uds'}</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['entrada', 'salida', 'ajuste'].map(t => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`py-2 rounded-xl text-sm font-medium capitalize transition-all ${
                  type === t
                    ? 'bg-[#0A0A0A] text-white shadow-sm'
                    : 'bg-[#F2F2F0] text-[#6B6B6B] hover:bg-[#E8E8E5]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div>
            <Label className="mb-1.5 block">Cantidad</Label>
            <Input type="number" min={0} value={qty} onChange={e => setQty(Number(e.target.value))} />
          </div>

          <div>
            <Label className="mb-1.5 block">Notas (opcional)</Label>
            <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Motivo del ajuste..." />
          </div>

          <div className="bg-[#F0F9F4] rounded-xl p-3 text-sm text-[#166534] border border-[#BBF7D0]">
            Nuevo stock: <span className="font-bold">{newTotal}</span> {product.unit || 'uds'}
            {newTotal < (product.min_stock || 0) && <span className="text-red-500 ml-2 font-medium">⚠ Bajo mínimo</span>}
          </div>
        </div>
        <div className="px-6 py-4 border-t border-[#F0F0ED] flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="flex-1 bg-[#e8c547] hover:bg-[#f0d060] text-[#0A0A0A] font-semibold border-0">
            {saving ? 'Guardando...' : 'Confirmar'}
          </Button>
        </div>
      </div>
    </div>
  );
}