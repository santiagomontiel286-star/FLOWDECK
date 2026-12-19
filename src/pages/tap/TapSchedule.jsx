import { useOutletContext } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Calendar, Clock } from 'lucide-react';
import { addDays, startOfWeek, format, isToday } from 'date-fns';
import { es } from 'date-fns/locale';

const S = {
  bg: '#F7F7F5',
  surface: '#FFFFFF',
  border: 'rgba(0,0,0,0.08)',
  text: '#0A0A0A',
  textSub: '#6B6B6B',
  textMuted: '#A0A0A0',
  todayBorder: 'rgba(0,0,0,0.20)',
  todayBg: '#F0F0EE',
};

export default function TapSchedule() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const email = profile?.user_email;
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  useEffect(() => {
    if (!bid || !email) return;
    const from = format(weekStart, 'yyyy-MM-dd');
    const to = format(addDays(weekStart, 6), 'yyyy-MM-dd');
    base44.entities.Shift.filter({ business_id: bid, employee_email: email }, '-date', 200)
      .then(data => setShifts(data.filter(s => s.date >= from && s.date <= to)))
      .catch(() => setShifts([]))
      .finally(() => setLoading(false));
  }, [bid, email]);

  const shiftsForDay = (day) => shifts.filter(s => s.date === format(day, 'yyyy-MM-dd'));
  const totalHours = shifts.reduce((sum, s) => {
    if (!s.start_time || !s.end_time) return sum;
    const [sh, sm] = s.start_time.split(':').map(Number);
    const [eh, em] = s.end_time.split(':').map(Number);
    return sum + ((eh * 60 + em) - (sh * 60 + sm)) / 60;
  }, 0);

  return (
    <div style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 24, fontFamily: "'Inter', sans-serif" }}>

      {/* Weekly summary */}
      <div style={{
        background: S.surface, border: `1px solid ${S.border}`,
        borderRadius: 12, padding: '16px 18px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div>
          <p style={{ fontSize: 10, fontWeight: 600, color: S.textMuted, letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 4 }}>
            Esta semana
          </p>
          <p style={{ fontSize: 24, fontWeight: 700, color: S.text, fontFamily: "'Space Grotesk', sans-serif" }}>
            {totalHours.toFixed(1)}h programadas
          </p>
        </div>
        <div style={{
          width: 44, height: 44, borderRadius: 10, background: '#F0F0EE',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Calendar style={{ width: 20, height: 20, color: S.text }} />
        </div>
      </div>

      {loading && (
        <p style={{ fontSize: 13, color: S.textMuted, textAlign: 'center', padding: '24px 0' }}>Cargando horario...</p>
      )}

      {/* Days */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {days.map(day => {
          const dayShifts = shiftsForDay(day);
          const today = isToday(day);
          return (
            <div key={day.toISOString()} style={{
              background: S.surface,
              border: `1px solid ${today ? S.todayBorder : S.border}`,
              borderRadius: 12,
              overflow: 'hidden',
            }}>
              {/* Day header */}
              <div style={{
                padding: '10px 14px',
                background: today ? S.todayBg : 'transparent',
                borderBottom: dayShifts.length > 0 ? `1px solid ${S.border}` : 'none',
                display: 'flex', alignItems: 'center', gap: 8,
              }}>
                {today && (
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: S.text, flexShrink: 0 }} />
                )}
                <p style={{
                  fontSize: 13, fontWeight: today ? 700 : 500,
                  color: today ? S.text : S.textSub,
                  textTransform: 'capitalize',
                }}>
                  {format(day, 'EEEE d', { locale: es })}{today ? ' · Hoy' : ''}
                </p>
              </div>

              {/* Shifts or free day */}
              {dayShifts.length > 0 ? (
                <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {dayShifts.map(s => (
                    <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                        background: '#F0F0EE',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Clock style={{ width: 14, height: 14, color: S.text }} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <p style={{ fontSize: 13, fontWeight: 600, color: S.text }}>{s.start_time} — {s.end_time}</p>
                        {s.role_label && <p style={{ fontSize: 11, color: S.textMuted }}>{s.role_label}</p>}
                      </div>
                      <span style={{
                        fontSize: 10, fontWeight: 500, padding: '2px 8px', borderRadius: 99,
                        background: s.status === 'confirmado' ? 'rgba(22,163,74,0.08)' : '#F0F0EE',
                        color: s.status === 'confirmado' ? '#16A34A' : S.textMuted,
                        border: `1px solid ${s.status === 'confirmado' ? 'rgba(22,163,74,0.15)' : S.border}`,
                      }}>
                        {s.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ padding: '10px 14px' }}>
                  <p style={{ fontSize: 12, color: S.textMuted }}>Día libre</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}