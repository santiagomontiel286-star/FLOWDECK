import { useOutletContext, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { localDate } from '@/lib/dates';
import { Clock, Calendar, MessageSquare, AlertTriangle, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const S = {
  bg: '#F7F7F5',
  surface: '#FFFFFF',
  border: 'rgba(0,0,0,0.08)',
  text: '#0A0A0A',
  textSub: '#6B6B6B',
  textMuted: '#A0A0A0',
  success: '#16A34A',
  successBg: '#F0FDF4',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  dangerBorder: 'rgba(220,38,38,0.15)',
};

function Card({ children, style }) {
  return (
    <div style={{
      background: S.surface,
      border: `1px solid ${S.border}`,
      borderRadius: 12,
      padding: '16px 18px',
      ...style,
    }}>
      {children}
    </div>
  );
}

function SectionLabel({ children }) {
  return (
    <p style={{
      fontSize: 10, fontWeight: 600, color: S.textMuted,
      letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10,
    }}>
      {children}
    </p>
  );
}

export default function TapHome() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const email = profile?.user_email;

  const [todayShifts, setTodayShifts] = useState([]);
  const [activeRecord, setActiveRecord] = useState(null);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    if (!bid || !email) return;
    const today = localDate();
    Promise.all([
      base44.entities.Shift.filter({ business_id: bid, employee_email: email, date: today }),
      base44.entities.TimeRecord.filter({ business_id: bid, employee_email: email, date: today }),
      base44.entities.StockAlert.filter({ business_id: bid, status: 'activa' }),
      base44.entities.TimeRecord.filter({ business_id: bid, employee_email: email, status: 'activo' }),
    ]).then(([shifts, records, stockAlerts, activeRecords]) => {
      setTodayShifts(shifts);
      setActiveRecord(activeRecords[0] || records.find(r => r.status === 'activo') || null);
      setAlerts(stockAlerts);
    }).catch(() => {});
  }, [bid, email]);

  const dayLabel = format(new Date(), "EEEE d 'de' MMMM", { locale: es });

  return (
    <div style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 24 }}>

      {/* Date strip */}
      <p style={{ fontSize: 12, color: S.textMuted, textTransform: 'capitalize', marginBottom: -8 }}>
        {dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1)}
      </p>

      {/* Fichaje activo */}
      {activeRecord && (
        <Card style={{ borderColor: 'rgba(22,163,74,0.20)', background: S.successBg }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: S.success }} />
            <p style={{ fontSize: 12, fontWeight: 600, color: S.success }}>Fichaje activo</p>
          </div>
          <p style={{ fontSize: 12, color: S.textSub }}>
            Entrada: {activeRecord.check_in ? format(new Date(activeRecord.check_in), 'HH:mm') : '—'}
          </p>
          <Link to="/tap/timekeeping" style={{ textDecoration: 'none' }}>
            <div style={{
              marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
              padding: '7px 0', borderRadius: 7,
              border: `1px solid rgba(22,163,74,0.25)`,
              background: 'transparent',
              fontSize: 12, fontWeight: 500, color: S.success, cursor: 'pointer',
            }}>
              Ver fichaje <ChevronRight style={{ width: 12, height: 12 }} />
            </div>
          </Link>
        </Card>
      )}

      {/* Turno */}
      <div>
        <SectionLabel>Tu turno de hoy</SectionLabel>
        <Card>
          {todayShifts.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {todayShifts.map(s => (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: 8, flexShrink: 0,
                    background: '#F0F0EE',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Calendar style={{ width: 14, height: 14, color: S.text }} />
                  </div>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 500, color: S.text }}>{s.role_label || 'Turno de trabajo'}</p>
                    <p style={{ fontSize: 11, color: S.textMuted }}>{s.start_time} — {s.end_time}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: 12, color: S.textMuted, textAlign: 'center', padding: '8px 0' }}>
              Sin turno asignado hoy
            </p>
          )}
        </Card>
      </div>

      {/* Acciones rápidas */}
      <div>
        <SectionLabel>Acciones rápidas</SectionLabel>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          {[
            { label: 'Fichar', icon: Clock, path: '/tap/timekeeping' },
            { label: 'Horario', icon: Calendar, path: '/tap/schedule' },
            { label: 'Chat', icon: MessageSquare, path: '/tap/chat' },
          ].map(a => (
            <Link key={a.path} to={a.path} style={{ textDecoration: 'none' }}>
              <div style={{
                background: S.surface,
                border: `1px solid ${S.border}`,
                borderRadius: 10,
                padding: '14px 8px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                cursor: 'pointer',
              }}>
                <a.icon style={{ width: 18, height: 18, color: S.text }} />
                <span style={{ fontSize: 11, color: S.textSub, fontWeight: 400 }}>{a.label}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Stock alerts */}
      {alerts.length > 0 && (
        <div>
          <SectionLabel>Alertas de stock</SectionLabel>
          <Card style={{ borderColor: S.dangerBorder, background: S.dangerBg }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle style={{ width: 14, height: 14, color: S.danger }} />
                <p style={{ fontSize: 12, fontWeight: 600, color: S.danger }}>
                  {alerts.length} producto{alerts.length > 1 ? 's' : ''} bajo mínimos
                </p>
              </div>
              <Link to="/tap/inventory" style={{ textDecoration: 'none' }}>
                <span style={{ fontSize: 11, color: S.danger, display: 'flex', alignItems: 'center', gap: 3 }}>
                  Ver <ChevronRight style={{ width: 11, height: 11 }} />
                </span>
              </Link>
            </div>
            <div>
              {alerts.slice(0, 3).map(a => (
                <div key={a.id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '7px 0', borderBottom: `1px solid rgba(220,38,38,0.10)`,
                }}>
                  <p style={{ fontSize: 12, color: S.text }}>{a.product_name}</p>
                  <span style={{ fontSize: 11, color: S.textMuted }}>{a.current_stock ?? 0} / {a.min_stock}</span>
                </div>
              ))}
              {alerts.length > 3 && (
                <p style={{ fontSize: 11, color: S.textMuted, textAlign: 'center', paddingTop: 8 }}>
                  +{alerts.length - 3} más
                </p>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}