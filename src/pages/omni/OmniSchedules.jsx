import { useOutletContext } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Plus, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { addDays, startOfWeek, format, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import ShiftModal from '@/components/omni/ShiftModal';

export default function OmniSchedules() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [shifts, setShifts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedDay, setSelectedDay] = useState(null);
  const [loading, setLoading] = useState(true);

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const loadShifts = () => {
    if (!bid) return;
    const from = format(weekStart, 'yyyy-MM-dd');
    const to = format(addDays(weekStart, 6), 'yyyy-MM-dd');
    base44.entities.Shift.filter({ business_id: bid }, '-date', 500)
      .then(data => {
        const week = data.filter(s => s.date >= from && s.date <= to);
        setShifts(week);
        setEmployees([...new Set(week.map(s => s.employee_email))]);
      })
      .catch(err => toast.error(err.message || 'No se pudieron cargar los turnos'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadShifts(); }, [bid, weekStart]);

  const shiftsForDay = (day) => shifts.filter(s => s.date === format(day, 'yyyy-MM-dd'));
  const shiftsForEmployeeDay = (email, day) => shifts.filter(s => s.employee_email === email && s.date === format(day, 'yyyy-MM-dd'));

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-space font-bold text-foreground">Horarios</h1>
          <p className="text-muted-foreground text-sm">{shifts.length} turnos esta semana</p>
        </div>
        <Button onClick={() => { setSelectedDay(new Date()); setShowModal(true); }} className="gradient-omni text-white border-0">
          <Plus className="w-4 h-4 mr-2" /> Nuevo turno
        </Button>
      </div>

      {/* Week navigator */}
      <div className="flex items-center gap-4">
        <button onClick={() => setWeekStart(d => addDays(d, -7))} className="p-2 rounded-lg hover:bg-muted transition-colors">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="font-medium text-foreground text-sm">
          {format(weekStart, "d 'de' MMMM", { locale: es })} — {format(addDays(weekStart, 6), "d 'de' MMMM yyyy", { locale: es })}
        </span>
        <button onClick={() => setWeekStart(d => addDays(d, 7))} className="p-2 rounded-lg hover:bg-muted transition-colors">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Grid */}
      <div className="bg-card rounded-2xl border border-border overflow-auto">
        <div className="min-w-[600px]">
          {/* Header */}
          <div className="grid grid-cols-[140px_repeat(7,1fr)] border-b border-border">
            <div className="p-3 text-xs font-semibold text-muted-foreground uppercase">Empleado</div>
            {days.map(d => {
              const isToday = isSameDay(d, new Date());
              return (
                <div key={d.toISOString()} className={`p-3 text-center border-l border-border ${isToday ? 'bg-primary/5' : ''}`}>
                  <p className={`text-xs font-semibold uppercase ${isToday ? 'text-primary' : 'text-muted-foreground'}`}>
                    {format(d, 'EEE', { locale: es })}
                  </p>
                  <p className={`text-sm font-bold mt-0.5 ${isToday ? 'text-primary' : 'text-foreground'}`}>{format(d, 'd')}</p>
                </div>
              );
            })}
          </div>

          {/* Rows */}
          {loading && (
            <div className="p-8 text-center text-muted-foreground text-sm">Cargando horarios...</div>
          )}
          {!loading && employees.length === 0 && (
            <div className="p-12 text-center">
              <Calendar className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No hay turnos esta semana. Crea el primero.</p>
            </div>
          )}
          {employees.map(email => (
            <div key={email} className="grid grid-cols-[140px_repeat(7,1fr)] border-b border-border last:border-b-0">
              <div className="p-3 flex items-start gap-2">
                <div className="w-7 h-7 rounded-full gradient-omni flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {email[0]?.toUpperCase()}
                </div>
                <p className="text-xs text-foreground font-medium truncate">{email}</p>
              </div>
              {days.map(d => {
                const dayShifts = shiftsForEmployeeDay(email, d);
                const isToday = isSameDay(d, new Date());
                return (
                  <div
                    key={d.toISOString()}
                    className={`p-2 border-l border-border min-h-[60px] cursor-pointer hover:bg-muted/20 transition-colors ${isToday ? 'bg-primary/5' : ''}`}
                    onClick={() => { setSelectedDay(d); setShowModal(true); }}
                  >
                    {dayShifts.map(s => (
                      <div key={s.id} className="gradient-omni text-white text-xs rounded-lg px-2 py-1 mb-1">
                        {s.start_time}–{s.end_time}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {showModal && (
        <ShiftModal
          businessId={bid}
          defaultDate={selectedDay ? format(selectedDay, 'yyyy-MM-dd') : undefined}
          onClose={() => setShowModal(false)}
          onSaved={loadShifts}
        />
      )}
    </div>
  );
}