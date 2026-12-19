import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useI18n } from '@/lib/i18nContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Users, CalendarDays } from 'lucide-react';
import { format } from 'date-fns';

const STATUSES = ['pending','confirmed','seated','completed','cancelled','no_show'];
const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-blue-100 text-blue-700',
  seated: 'bg-green-100 text-green-700',
  completed: 'bg-gray-100 text-gray-700',
  cancelled: 'bg-red-100 text-red-700',
  no_show: 'bg-orange-100 text-orange-700',
};

export default function OmniReservations() {
  const { t } = useI18n();
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ client_name: '', phone: '', date: '', table_number: '', guests: '', notes: '', status: 'pending' });

  const { data: reservations = [] } = useQuery({
    queryKey: ['reservations', bid],
    queryFn: () => base44.entities.Reservation.filter({ business_id: bid }, '-date', 50),
    enabled: !!bid,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Reservation.create({ ...data, business_id: bid, guests: parseInt(data.guests) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reservations', bid] }); setOpen(false); setForm({ client_name: '', phone: '', date: '', table_number: '', guests: '', notes: '', status: 'pending' }); },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => base44.entities.Reservation.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reservations', bid] }),
  });

  const today = new Date().toISOString().split('T')[0];
  const todayRes = reservations.filter(r => r.date?.startsWith(today));

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-space font-bold">{t('reservations')}</h1>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" />{t('addReservation')}</Button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Reservas hoy</p>
          <p className="text-3xl font-bold">{todayRes.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Comensales hoy</p>
          <p className="text-3xl font-bold">{todayRes.reduce((s, r) => s + (r.guests || 0), 0)}</p>
        </Card>
      </div>

      <div className="space-y-3">
        {reservations.map(r => (
          <Card key={r.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-sm">{r.client_name}</p>
                  <Badge className={STATUS_COLORS[r.status]}>{r.status}</Badge>
                </div>
                <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><CalendarDays className="w-3 h-3" />{r.date ? format(new Date(r.date), 'dd MMM HH:mm') : ''}</span>
                  <span className="flex items-center gap-1"><Users className="w-3 h-3" />{r.guests} personas</span>
                  {r.table_number && <span>Mesa {r.table_number}</span>}
                </div>
                {r.notes && <p className="text-xs text-muted-foreground mt-1">{r.notes}</p>}
              </div>
              <Select value={r.status} onValueChange={v => updateStatus.mutate({ id: r.id, status: v })}>
                <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </Card>
        ))}
        {reservations.length === 0 && <p className="text-sm text-muted-foreground text-center py-12">Sin reservas</p>}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('addReservation')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder={t('clientName')} value={form.client_name} onChange={e => setForm(f => ({ ...f, client_name: e.target.value }))} />
            <Input placeholder={t('phone')} value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            <Input type="datetime-local" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="Mesa" value={form.table_number} onChange={e => setForm(f => ({ ...f, table_number: e.target.value }))} />
              <Input type="number" placeholder={t('guests')} value={form.guests} onChange={e => setForm(f => ({ ...f, guests: e.target.value }))} />
            </div>
            <Input placeholder={t('notes')} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
            <Button onClick={() => createMutation.mutate(form)} disabled={!form.client_name || !form.date}>{t('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}