import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useI18n } from '@/lib/i18nContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Star } from 'lucide-react';
import EmptyState from '@/components/shared/EmptyState';
import { format } from 'date-fns';

const TYPE_COLORS = { positive: 'bg-green-100 text-green-700', negative: 'bg-red-100 text-red-700', neutral: 'bg-gray-100 text-gray-600' };

export default function OmniPerformance() {
  const { t } = useI18n();
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ employee_email: '', employee_name: '', note: '', rating: '3', type: 'neutral' });

  const { data: notes = [] } = useQuery({
    queryKey: ['performance', bid],
    queryFn: () => base44.entities.PerformanceNote.filter({ business_id: bid }, '-created_date', 50),
    enabled: !!bid,
  });

  const createNote = useMutation({
    mutationFn: (data) => base44.entities.PerformanceNote.create({ ...data, business_id: bid, rating: parseInt(data.rating) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['performance', bid] }); setOpen(false); setForm({ employee_email: '', employee_name: '', note: '', rating: '3', type: 'neutral' }); },
  });

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-space font-bold">{t('performance')}</h1>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" />{t('addNote')}</Button>
      </div>

      {notes.length === 0 && (
        <EmptyState
          icon={Star}
          title="Sin notas de rendimiento"
          description="Registra observaciones positivas o negativas sobre tu equipo. Útil para evaluaciones y toma de decisiones."
          action="Añadir primera nota"
          onAction={() => setOpen(true)}
        />
      )}
      <div className="space-y-3">
        {notes.map(n => (
          <Card key={n.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <p className="font-semibold text-sm">{n.employee_name || n.employee_email}</p>
                  <Badge className={TYPE_COLORS[n.type]}>{n.type}</Badge>
                  <div className="flex">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`w-3 h-3 ${i < (n.rating || 0) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'}`} />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{n.note}</p>
                {n.created_date && <p className="text-xs text-muted-foreground/60 mt-1">{format(new Date(n.created_date), 'dd MMM yyyy')}</p>}
              </div>
            </div>
          </Card>
        ))}
        {/* lista vacía ya gestionada por EmptyState arriba */}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('addNote')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Email del empleado" value={form.employee_email} onChange={e => setForm(f => ({ ...f, employee_email: e.target.value }))} />
            <Input placeholder="Nombre del empleado" value={form.employee_name} onChange={e => setForm(f => ({ ...f, employee_name: e.target.value }))} />
            <Textarea placeholder="Nota..." value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} rows={3} />
            <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="positive">Positiva</SelectItem>
                <SelectItem value="neutral">Neutral</SelectItem>
                <SelectItem value="negative">Negativa</SelectItem>
              </SelectContent>
            </Select>
            <Select value={form.rating} onValueChange={v => setForm(f => ({ ...f, rating: v }))}>
              <SelectTrigger><SelectValue placeholder="Valoración (1-5)" /></SelectTrigger>
              <SelectContent>
                {['1','2','3','4','5'].map(r => <SelectItem key={r} value={r}>{r} ★</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
            <Button onClick={() => createNote.mutate(form)} disabled={!form.note}>{t('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}