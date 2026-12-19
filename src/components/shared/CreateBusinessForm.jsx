import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { callFunction } from '@/api/server';
import { setCachedProfile } from '@/lib/useUserProfile';

const FIELDS = [
  { label: 'Nombre del negocio *', key: 'name', type: 'text' },
  { label: 'Sector / Industria', key: 'industry', type: 'text' },
  { label: 'Dirección', key: 'address', type: 'text' },
  { label: 'Teléfono', key: 'phone', type: 'tel' },
];

/** Alta de un negocio. Quien lo crea queda como jefe (lo decide el servidor). */
export default function CreateBusinessForm({ onCreated, onCancel, submitLabel = 'Crear negocio' }) {
  const [form, setForm] = useState({ name: '', industry: '', address: '', phone: '', timezone: 'Europe/Madrid', currency: 'EUR' });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e?.preventDefault();
    if (!form.name.trim()) return toast.error('El nombre es obligatorio');
    setSaving(true);
    try {
      const { business, profile } = await callFunction('createBusiness', form);
      setCachedProfile(profile);
      toast.success(`Negocio "${business.name}" creado`);
      onCreated?.(business, profile);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 text-left">
      {FIELDS.map((f) => (
        <div key={f.key}>
          <Label className="text-xs text-muted-foreground mb-1.5 block">{f.label}</Label>
          <Input type={f.type} value={form[f.key]} onChange={(e) => set(f.key, e.target.value)} maxLength={120} />
        </div>
      ))}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground mb-1.5 block">Zona horaria</Label>
          <Input value={form.timezone} onChange={(e) => set('timezone', e.target.value)} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1.5 block">Divisa</Label>
          <Input value={form.currency} maxLength={3} onChange={(e) => set('currency', e.target.value.toUpperCase())} />
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel} className="flex-1">Cancelar</Button>}
        <Button type="submit" disabled={saving} className="flex-1">
          {saving ? 'Creando...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
