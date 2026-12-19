import { useOutletContext } from 'react-router-dom';
import { localDate } from '@/lib/dates';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { callFunction } from '@/api/server';
import { Clock, Search, Euro, Plus } from 'lucide-react';
import EmptyState from '@/components/shared/EmptyState';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import ManualTimeRecordDialog from '@/components/omni/ManualTimeRecordDialog';

export default function OmniTimekeeping() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const [records, setRecords] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState(localDate());
  const [showManual, setShowManual] = useState(false);

  useEffect(() => {
    if (!bid) return;
    setLoading(true);
    Promise.all([
      base44.entities.TimeRecord.filter({ business_id: bid, date: dateFilter }, '-created_date', 50),
      callFunction('teamMember', { action: 'list', business_id: bid }).then(r => r.members || []).catch(() => []),
    ]).then(([recs, profs]) => {
      setRecords(recs);
      const map = {};
      profs.forEach(p => { map[p.user_email] = p; });
      setProfiles(map);
      setLoading(false);
    });
  }, [bid, dateFilter]);

  useEffect(() => {
    if (!bid) return;
    const unsub = base44.entities.TimeRecord.subscribe((event) => {
      if (event.data?.business_id !== bid) return;
      if (event.type === 'create') setRecords(prev => [event.data, ...prev]);
      if (event.type === 'update') setRecords(prev => prev.map(r => r.id === event.id ? event.data : r));
    });
    return unsub;
  }, [bid]);

  const filtered = records.filter(r =>
    r.employee_name?.toLowerCase().includes(search.toLowerCase()) ||
    r.employee_email?.toLowerCase().includes(search.toLowerCase())
  );

  const totalHours = filtered.reduce((s, r) => s + (r.total_hours || 0), 0);
  const totalCost = filtered.reduce((s, r) => {
    const rate = profiles[r.employee_email]?.hourly_rate || 0;
    return s + (r.total_hours || 0) * rate;
  }, 0);

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-space font-bold text-foreground">Fichajes</h1>
          <p className="text-muted-foreground text-sm">
            {filtered.length} registros · {totalHours.toFixed(1)}h totales ·{' '}
            <span className="text-amber-600 font-semibold">{totalCost.toFixed(2)}€ coste laboral</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value)}
            className="text-sm border border-border rounded-lg px-3 py-2 bg-card text-foreground"
          />
          <Button onClick={() => setShowManual(true)} size="sm" className="gradient-omni text-white border-0">
            <Plus className="w-4 h-4 mr-1" /> Fichaje manual
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Buscar empleado..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
      </div>

      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_100px] text-xs font-semibold text-muted-foreground uppercase tracking-wide px-4 py-3 border-b border-border bg-muted/30">
          <span>Empleado</span>
          <span>Entrada</span>
          <span>Salida</span>
          <span>Horas</span>
          <span className="flex items-center gap-1"><Euro className="w-3 h-3" /> Coste</span>
          <span>Estado</span>
        </div>

        {loading && <div className="p-8 text-center text-muted-foreground text-sm">Cargando fichajes...</div>}
        {!loading && filtered.length === 0 && (
          <EmptyState
            icon={Clock}
            title="Sin fichajes para esta fecha"
            description="Los empleados registran sus entradas y salidas desde la app Tap Work."
            action="Registrar fichaje manual"
            onAction={() => setShowManual(true)}
          />
        )}

        <div className="divide-y divide-border">
          {filtered.map(r => {
            const rate = profiles[r.employee_email]?.hourly_rate || 0;
            const cost = (r.total_hours || 0) * rate;
            return (
              <div key={r.id} className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_100px] items-center px-4 py-3 hover:bg-muted/20 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full gradient-omni flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {r.employee_name?.[0] || '?'}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{r.employee_name || '—'}</p>
                    <p className="text-xs text-muted-foreground">{r.employee_email}</p>
                  </div>
                </div>
                <span className="text-sm text-foreground">
                  {r.check_in ? format(new Date(r.check_in), 'HH:mm') : '—'}
                </span>
                <span className="text-sm text-foreground">
                  {r.check_out
                    ? format(new Date(r.check_out), 'HH:mm')
                    : <span className="text-emerald-500 font-medium">En curso</span>}
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {r.total_hours ? `${r.total_hours.toFixed(2)}h` : '—'}
                </span>
                <span className="text-sm font-semibold text-amber-600">
                  {rate > 0
                    ? (r.total_hours
                        ? `${cost.toFixed(2)}€`
                        : <span className="text-xs text-muted-foreground">{rate}€/h</span>)
                    : <span className="text-xs text-muted-foreground/40">—</span>}
                </span>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium w-fit ${
                  r.status === 'activo' ? 'bg-emerald-50 text-emerald-600' :
                  r.status === 'completado' ? 'bg-blue-50 text-blue-600' :
                  'bg-gray-100 text-gray-500'
                }`}>
                  {r.status === 'activo' ? 'Activo' : r.status === 'completado' ? 'Completado' : 'Pendiente'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {showManual && (
        <ManualTimeRecordDialog
          businessId={bid}
          onClose={() => setShowManual(false)}
          onSaved={() => {
            setLoading(true);
            base44.entities.TimeRecord.filter({ business_id: bid, date: dateFilter }, '-created_date', 50)
              .then(recs => { setRecords(recs); setLoading(false); });
          }}
        />
      )}
    </div>
  );
}