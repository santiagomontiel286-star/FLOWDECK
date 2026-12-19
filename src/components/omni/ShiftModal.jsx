import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function ShiftModal({ businessId, defaultDate, onClose, onSaved }) {
  const [form, setForm] = useState({
    business_id: businessId,
    employee_email: '',
    employee_name: '',
    date: defaultDate || new Date().toISOString().split('T')[0],
    start_time: '09:00',
    end_time: '17:00',
    role_label: '',
    notes: '',
    status: 'programado',
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSave = async () => {
    if (!form.employee_email || !form.date) return toast.error('Email y fecha son obligatorios');
    setSaving(true);
    await base44.entities.Shift.create(form);
    toast.success('Turno creado correctamente');
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md border border-border">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-space font-bold text-foreground">Nuevo turno</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          {[
            { label: 'Email del empleado *', key: 'employee_email', type: 'email' },
            { label: 'Nombre', key: 'employee_name', type: 'text' },
            { label: 'Fecha *', key: 'date', type: 'date' },
            { label: 'Hora inicio', key: 'start_time', type: 'time' },
            { label: 'Hora fin', key: 'end_time', type: 'time' },
            { label: 'Puesto / Rol', key: 'role_label', type: 'text' },
            { label: 'Notas', key: 'notes', type: 'text' },
          ].map(f => (
            <div key={f.key}>
              <Label className="text-xs text-muted-foreground mb-1.5 block">{f.label}</Label>
              <Input type={f.type} value={form[f.key]} onChange={e => set(f.key, e.target.value)} />
            </div>
          ))}
        </div>
        <div className="px-6 py-4 border-t border-border flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="flex-1 gradient-omni text-white border-0">
            {saving ? 'Guardando...' : 'Crear turno'}
          </Button>
        </div>
      </div>
    </div>
  );
}