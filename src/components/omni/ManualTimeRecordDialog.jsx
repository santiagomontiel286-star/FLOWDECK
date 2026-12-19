import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ManualTimeRecordDialog({ businessId, onClose, onSaved }) {
  const [form, setForm] = useState({
    employee_email: '',
    employee_name: '',
    date: new Date().toISOString().split('T')[0],
    check_in_time: '09:00',
    check_out_time: '17:00',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (!form.employee_email || !form.date) return;
    setSaving(true);

    const checkIn = new Date(`${form.date}T${form.check_in_time}:00`);
    const checkOut = form.check_out_time ? new Date(`${form.date}T${form.check_out_time}:00`) : null;
    const totalHours = checkOut ? (checkOut - checkIn) / 3600000 : null;

    await base44.entities.TimeRecord.create({
      business_id: businessId,
      employee_email: form.employee_email,
      employee_name: form.employee_name || form.employee_email,
      date: form.date,
      check_in: checkIn.toISOString(),
      check_out: checkOut?.toISOString() || null,
      total_hours: totalHours,
      status: checkOut ? 'completado' : 'activo',
      notes: form.notes,
    });

    setSaving(false);
    onSaved?.();
    onClose();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar fichaje manual</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Email empleado *</Label>
              <Input value={form.employee_email} onChange={e => set('employee_email', e.target.value)} placeholder="email@ejemplo.com" />
            </div>
            <div className="space-y-1.5">
              <Label>Nombre</Label>
              <Input value={form.employee_name} onChange={e => set('employee_name', e.target.value)} placeholder="Nombre completo" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Fecha *</Label>
            <Input type="date" value={form.date} onChange={e => set('date', e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Hora entrada</Label>
              <Input type="time" value={form.check_in_time} onChange={e => set('check_in_time', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Hora salida</Label>
              <Input type="time" value={form.check_out_time} onChange={e => set('check_out_time', e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Notas</Label>
            <Input value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Motivo del fichaje manual..." />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancelar</Button>
          <Button onClick={handleSave} disabled={saving || !form.employee_email} className="flex-1 gradient-omni text-white border-0">
            {saving ? 'Guardando...' : 'Guardar fichaje'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}