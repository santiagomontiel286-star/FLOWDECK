import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useI18n } from '@/lib/i18nContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, CheckCircle2, Circle, Clock, ClipboardList } from 'lucide-react';
import EmptyState from '@/components/shared/EmptyState';

const PRIORITY_COLORS = { low: 'bg-gray-100 text-gray-600', medium: 'bg-blue-100 text-blue-700', high: 'bg-orange-100 text-orange-700', urgent: 'bg-red-100 text-red-700' };
const STATUS_ICONS = { pending: Circle, in_progress: Clock, completed: CheckCircle2 };

export default function OmniTasks() {
  const { t } = useI18n();
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', assigned_to: '', priority: 'medium', status: 'pending', due_date: '' });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', bid],
    queryFn: () => base44.entities.Task.filter({ business_id: bid }, '-created_date', 50),
    enabled: !!bid,
  });

  const createTask = useMutation({
    mutationFn: (data) => base44.entities.Task.create({ ...data, business_id: bid }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks', bid] }); setOpen(false); setForm({ title: '', description: '', assigned_to: '', priority: 'medium', status: 'pending', due_date: '' }); },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => base44.entities.Task.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', bid] }),
  });

  const deleteTask = useMutation({
    mutationFn: (id) => base44.entities.Task.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', bid] }),
  });

  const pending = tasks.filter(t => t.status === 'pending');
  const inProgress = tasks.filter(t => t.status === 'in_progress');
  const completed = tasks.filter(t => t.status === 'completed');

  const TaskCard = ({ task }) => {
    const StatusIcon = STATUS_ICONS[task.status] || Circle;
    return (
      <Card className="p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 flex-1 min-w-0">
            <StatusIcon className={`w-4 h-4 mt-0.5 shrink-0 ${task.status === 'completed' ? 'text-green-500' : 'text-muted-foreground'}`} />
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium ${task.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>{task.title}</p>
              {task.description && <p className="text-xs text-muted-foreground mt-0.5">{task.description}</p>}
              {task.assigned_to && <p className="text-xs text-muted-foreground">→ {task.assigned_to}</p>}
            </div>
          </div>
          <Badge className={`${PRIORITY_COLORS[task.priority]} text-xs shrink-0`}>{task.priority}</Badge>
        </div>
        <div className="flex gap-2 flex-wrap">
          {task.status !== 'in_progress' && task.status !== 'completed' && (
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => updateStatus.mutate({ id: task.id, status: 'in_progress' })}>En curso</Button>
          )}
          {task.status !== 'completed' && (
            <Button size="sm" variant="outline" className="h-7 text-xs text-green-600" onClick={() => updateStatus.mutate({ id: task.id, status: 'completed' })}>Completar</Button>
          )}
          <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive ml-auto" onClick={() => deleteTask.mutate(task.id)}>Eliminar</Button>
        </div>
      </Card>
    );
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-space font-bold">{t('tasks')}</h1>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" />{t('addTask')}</Button>
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Sin tareas creadas"
          description="Crea y asigna tareas a tu equipo por departamento. Haz seguimiento del progreso en tiempo real."
          action="Crear tarea"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{t('pending')} ({pending.length})</h3>
            {pending.map(task => <TaskCard key={task.id} task={task} />)}
          </div>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{t('in_progress')} ({inProgress.length})</h3>
            {inProgress.map(task => <TaskCard key={task.id} task={task} />)}
          </div>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{t('completed')} ({completed.length})</h3>
            {completed.map(task => <TaskCard key={task.id} task={task} />)}
          </div>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('addTask')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder={t('taskTitle')} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            <Input placeholder={t('description')} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            <Input placeholder={t('assignedTo')} value={form.assigned_to} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))} />
            <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
              <SelectTrigger><SelectValue placeholder={t('priority')} /></SelectTrigger>
              <SelectContent>
                {['low','medium','high','urgent'].map(p => <SelectItem key={p} value={p}>{t(p)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
            <Button onClick={() => createTask.mutate(form)} disabled={!form.title}>{t('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}