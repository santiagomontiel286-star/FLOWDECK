import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function ProductModal({ product, businessId, onClose, onSaved }) {
  const [form, setForm] = useState(product || {
    business_id: businessId,
    name: '', sku: '', category: '',
    stock_sellado: 0, stock_en_uso: 0,
    min_stock: 5, unit: 'uds', cost_price: '', sell_price: '', supplier: '',
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSave = async () => {
    if (!form.name) return toast.error('El nombre es obligatorio');
    if (!form.business_id) return toast.error('No hay negocio activo');
    setSaving(true);
    try {
      // Ensure numeric fields are numbers, remove empty strings
      const numericFields = ['stock_sellado', 'stock_en_uso', 'min_stock', 'max_stock', 'cost_price', 'sell_price'];
      const payload = { ...form };
      numericFields.forEach(k => {
        const v = payload[k];
        if (v === '' || v === null || v === undefined) {
          delete payload[k];
        } else {
          payload[k] = Number(v);
        }
      });
      if (product?.id) {
        await base44.entities.Product.update(product.id, payload);
      } else {
        await base44.entities.Product.create(payload);
      }
      toast.success(product ? 'Producto actualizado' : 'Producto creado');
      onSaved();
      onClose();
    } catch (err) {
      toast.error('Error al guardar: ' + (err?.message || 'Inténtalo de nuevo'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-[#E8E8E5]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F0F0ED]">
          <h2 className="font-space font-semibold text-[#0A0A0A] text-base">{product ? 'Editar producto' : 'Nuevo producto'}</h2>
          <button onClick={onClose} className="text-[#ABABAB] hover:text-[#0A0A0A] transition-colors rounded-lg p-1 hover:bg-[#F7F7F5]"><X className="w-4 h-4" /></button>
        </div>
        <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {[
            { label: 'Nombre *', key: 'name', type: 'text' },
            { label: 'SKU / Código', key: 'sku', type: 'text' },
            { label: 'Categoría', key: 'category', type: 'text' },
            { label: 'Unidad (uds, kg, L...)', key: 'unit', type: 'text' },
            { label: 'Stock sellado (almacén)', key: 'stock_sellado', type: 'number' },
            { label: 'Stock en uso (cocina/servicio)', key: 'stock_en_uso', type: 'number' },
            { label: 'Stock mínimo', key: 'min_stock', type: 'number' },
            { label: 'Stock máximo (para reposición)', key: 'max_stock', type: 'number' },
            { label: 'Precio coste (€)', key: 'cost_price', type: 'number' },
            { label: 'Precio venta (€)', key: 'sell_price', type: 'number' },
            { label: 'Proveedor', key: 'supplier', type: 'text' },
          ].map(f => (
            <div key={f.key}>
              <Label className="mb-1.5 block">{f.label}</Label>
              <Input
                type={f.type}
                value={form[f.key] ?? ''}
                onChange={e => set(f.key, f.type === 'number' ? e.target.value : e.target.value)}
              />
            </div>
          ))}
        </div>
        <div className="px-6 py-4 border-t border-[#F0F0ED] flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="flex-1 bg-[#e8c547] hover:bg-[#f0d060] text-[#0A0A0A] font-semibold border-0">
            {saving ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </div>
    </div>
  );
}