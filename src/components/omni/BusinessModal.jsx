import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function BusinessModal({ business, onClose, onSaved }) {
  const [form, setForm] = useState(business || {
    name: '', industry: '', address: '', phone: '',
    timezone: 'Europe/Madrid', currency: 'EUR', is_active: true,
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSave = async () => {
    if (!form.name) return toast.error('El nombre es obligatorio');
    setSaving(true);
    if (business?.id) {
      await base44.entities.Business.update(business.id, form);
    } else {
      await base44.entities.Business.create(form);
    }
    toast.success(business ? 'Negocio actualizado' : 'Negocio creado');
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md border border-border">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-space font-bold text-foreground">{business ? 'Editar negocio' : 'Nuevo negocio'}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          {[
            { label: 'Nombre *', key: 'name', type: 'text' },
            { label: 'Sector / Industria', key: 'industry', type: 'text' },
            { label: 'Dirección', key: 'address', type: 'text' },
            { label: 'Teléfono', key: 'phone', type: 'tel' },
            { label: 'Zona horaria', key: 'timezone', type: 'text' },
            { label: 'Divisa', key: 'currency', type: 'text' },
          ].map(f => (
            <div key={f.key}>
              <Label className="text-xs text-muted-foreground mb-1.5 block">{f.label}</Label>
              <Input type={f.type} value={form[f.key] ?? ''} onChange={e => set(f.key, e.target.value)} />
            </div>
          ))}
        </div>
        <div className="px-6 py-4 border-t border-border flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="flex-1 gradient-omni text-white border-0">
            {saving ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </div>
    </div>
  );
}