import { useOutletContext, Link } from 'react-router-dom';
import { localDate, serverLocalDay } from '@/lib/dates';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import {
  Package, Clock, AlertTriangle, ArrowUpRight, ArrowDownRight,
  TrendingUp, TrendingDown, Users, ChevronRight, Zap
} from 'lucide-react';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import OnboardingBanner from '@/components/omni/OnboardingBanner';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

// ── Design tokens ─────────────────────────────────────────────────────────────
const S = {
  bg: '#F7F7F5',
  surface: '#FFFFFF',
  border: 'rgba(0,0,0,0.08)',
  borderStrong: 'rgba(0,0,0,0.14)',
  text: '#0A0A0A',
  textSub: '#6B6B6B',
  textMuted: '#A0A0A0',
  accent: '#0A0A0A',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  dangerBorder: 'rgba(220,38,38,0.18)',
  success: '#16A34A',
  successBg: '#F0FDF4',
  warn: '#D97706',
  warnBg: '#FFFBEB',
};

function Divider() {
  return <div style={{ height: 1, background: S.border, margin: '0 -1px' }} />;
}

function KpiPrimary({ label, value, sub, trend, trendUp }) {
  return (
    <div style={{
      background: S.surface,
      border: `1px solid ${S.border}`,
      borderRadius: 12,
      padding: '24px 28px',
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
    }}>
      <p style={{ fontSize: 11, fontWeight: 500, color: S.textMuted, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{label}</p>
      <p style={{ fontSize: 42, fontWeight: 700, color: S.text, lineHeight: 1.1, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.02em' }}>{value}</p>
      {sub && <p style={{ fontSize: 13, color: S.textSub, marginTop: 2 }}>{sub}</p>}
      {trend && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 6 }}>
          {trendUp
            ? <TrendingUp style={{ width: 12, height: 12, color: S.success }} />
            : <TrendingDown style={{ width: 12, height: 12, color: S.danger }} />
          }
          <span style={{ fontSize: 11, color: trendUp ? S.success : S.danger, fontWeight: 500 }}>{trend}</span>
        </div>
      )}
    </div>
  );
}

function KpiSecondary({ label, value, icon: Icon, status }) {
  const colors = {
    ok: { color: S.success, bg: S.successBg },
    warn: { color: S.warn, bg: S.warnBg },
    danger: { color: S.danger, bg: S.dangerBg },
    neutral: { color: S.textSub, bg: '#F5F5F5' },
  };
  const c = colors[status] || colors.neutral;
  return (
    <div style={{
      background: S.surface,
      border: `1px solid ${S.border}`,
      borderRadius: 10,
      padding: '16px 20px',
      display: 'flex',
      alignItems: 'center',
      gap: 14,
    }}>
      <div style={{ width: 36, height: 36, borderRadius: 8, background: c.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon style={{ width: 16, height: 16, color: c.color }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 11, color: S.textMuted, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
        <p style={{ fontSize: 22, fontWeight: 700, color: S.text, fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1.2 }}>{value}</p>
      </div>
    </div>
  );
}

function AlertRow({ alert }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '10px 0',
      borderBottom: `1px solid ${S.border}`,
    }}>
      <div style={{ width: 6, height: 6, borderRadius: '50%', background: S.danger, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 13, fontWeight: 500, color: S.text }}>{alert.product_name}</p>
        <p style={{ fontSize: 11, color: S.textMuted }}>Stock: {alert.current_stock} · Mín: {alert.min_stock}</p>
      </div>
      <Link to="/omni/inventory">
        <button style={{
          fontSize: 11, fontWeight: 600, color: S.text,
          background: 'transparent', border: `1px solid ${S.borderStrong}`,
          borderRadius: 6, padding: '3px 10px', cursor: 'pointer',
          display: 'flex', alignItems: 'center', gap: 4,
        }}>
          Pedir <ChevronRight style={{ width: 10, height: 10 }} />
        </button>
      </Link>
    </div>
  );
}

function MovRow({ m }) {
  const isIn = m.type === 'entrada';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: `1px solid ${S.border}` }}>
      <div style={{
        width: 28, height: 28, borderRadius: 6, flexShrink: 0,
        background: isIn ? S.successBg : S.dangerBg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {isIn
          ? <ArrowUpRight style={{ width: 13, height: 13, color: S.success }} />
          : <ArrowDownRight style={{ width: 13, height: 13, color: S.danger }} />
        }
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 12, fontWeight: 500, color: S.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.product_name}</p>
        <p style={{ fontSize: 11, color: S.textMuted, textTransform: 'capitalize' }}>{m.type} · {m.quantity} uds</p>
      </div>
    </div>
  );
}

function TimeRow({ r }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderBottom: `1px solid ${S.border}` }}>
      <div style={{
        width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
        background: S.accent, display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#FFF', fontSize: 11, fontWeight: 700,
      }}>
        {r.employee_name?.[0]?.toUpperCase() || '?'}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 13, fontWeight: 500, color: S.text }}>{r.employee_name}</p>
        <p style={{ fontSize: 11, color: S.textMuted }}>
          {r.check_in ? new Date(r.check_in).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
          {' → '}
          {r.check_out ? new Date(r.check_out).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : 'En curso'}
        </p>
      </div>
      <span style={{
        fontSize: 11, fontWeight: 600, borderRadius: 5, padding: '2px 8px',
        background: r.status === 'activo' ? S.successBg : '#F5F5F5',
        color: r.status === 'activo' ? S.success : S.textMuted,
      }}>
        {r.status === 'activo' ? '● Activo' : `${r.total_hours?.toFixed(1) || 0}h`}
      </span>
    </div>
  );
}

function Panel({ title, children, action, actionHref, style }) {
  return (
    <div style={{
      background: S.surface,
      border: `1px solid ${S.border}`,
      borderRadius: 12,
      overflow: 'hidden',
      ...style,
    }}>
      <div style={{ padding: '16px 20px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${S.border}` }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: S.text, letterSpacing: '0.03em' }}>{title}</p>
        {action && actionHref && (
          <Link to={actionHref}>
            <span style={{ fontSize: 11, color: S.textMuted, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 2 }}>
              Ver todo <ChevronRight style={{ width: 11, height: 11 }} />
            </span>
          </Link>
        )}
      </div>
      <div style={{ padding: '4px 20px 12px' }}>
        {children}
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function OmniDashboard() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;

  const [stats, setStats] = useState({ products: 0, alerts: 0, hoursToday: 0, shiftsToday: 0, revenue: 0, cogs: 0 });
  const [alerts, setAlerts] = useState([]);
  const [recentMovements, setRecentMovements] = useState([]);
  const [timeRecords, setTimeRecords] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [loading, setLoading] = useState(true);

  const today = localDate();

  useEffect(() => {
    if (!bid) return;
    Promise.all([
      base44.entities.Product.filter({ business_id: bid }),
      base44.entities.StockAlert.filter({ business_id: bid, status: 'activa' }),
      base44.entities.StockMovement.filter({ business_id: bid }, '-created_date', 50),
      base44.entities.TimeRecord.filter({ business_id: bid, date: today }),
      base44.entities.Shift.filter({ business_id: bid, date: today }),
      base44.entities.SaleTicket.filter({ business_id: bid }, '-created_date', 200),
    ]).then(([products, activeAlerts, movements, times, shifts, tickets]) => {
      const totalHours = times.reduce((s, r) => s + (r.total_hours || 0), 0);
      const todayTickets = tickets.filter(t => serverLocalDay(t.created_date) === today);
      const revenue = todayTickets.reduce((s, t) => s + (t.total_revenue || 0), 0);
      const cogs = todayTickets.reduce((s, t) => s + (t.total_cogs || 0), 0);

      setStats({
        products: products.length,
        alerts: activeAlerts.length,
        hoursToday: totalHours.toFixed(1),
        shiftsToday: shifts.length,
        revenue,
        cogs,
      });
      setAlerts(activeAlerts.slice(0, 4));
      setRecentMovements(movements.slice(0, 6));
      setTimeRecords(times.slice(0, 6));

      const dayLabels = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
      const last7 = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        return { dateStr: localDate(d), day: dayLabels[d.getDay()], movs: 0 };
      });
      movements.forEach(m => {
        const dateStr = serverLocalDay(m.created_date);
        const slot = last7.find(s => s.dateStr === dateStr);
        if (slot) slot.movs += 1;
      });
      setWeeklyData(last7);
      setLoading(false);
    });
  }, [bid]);

  useEffect(() => {
    if (!bid) return;
    const unsub = base44.entities.StockMovement.subscribe((event) => {
      if (event.data?.business_id !== bid) return;
      if (event.type === 'create') setRecentMovements(prev => [event.data, ...prev].slice(0, 6));
    });
    return unsub;
  }, [bid]);

  const margin = stats.revenue > 0 ? ((stats.revenue - stats.cogs) / stats.revenue * 100).toFixed(1) : null;
  const dayLabel = format(new Date(), "EEEE d 'de' MMMM", { locale: es });
  const dayLabelCap = dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1);

  return (
    <div style={{ background: S.bg, minHeight: '100vh', padding: '28px 32px', fontFamily: "'Inter', sans-serif" }}>

      {/* ── Header ── */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <p style={{ fontSize: 11, color: S.textMuted, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 4 }}>
              {dayLabelCap}
            </p>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: S.text, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.01em' }}>
              Vista de operaciones
            </h1>
          </div>
          {stats.alerts > 0 && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: S.dangerBg, border: `1px solid ${S.dangerBorder}`,
              borderRadius: 8, padding: '6px 12px',
            }}>
              <Zap style={{ width: 13, height: 13, color: S.danger }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: S.danger }}>
                {stats.alerts} alerta{stats.alerts !== 1 ? 's' : ''} activa{stats.alerts !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Onboarding ── */}
      <div style={{ marginBottom: 24 }}>
        <OnboardingBanner bid={bid} />
      </div>

      {/* ── BLOQUE 1: KPIs principales ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
        <KpiPrimary
          label="Ingresos hoy"
          value={loading ? '—' : `${stats.revenue.toFixed(0)} €`}
          sub={stats.cogs > 0 ? `COGS: ${stats.cogs.toFixed(0)} €` : 'Sin ventas registradas aún'}
          trend={margin ? `${margin}% margen bruto` : null}
          trendUp={margin >= 30}
        />
        <KpiSecondary
          label="Stock crítico"
          value={loading ? '—' : stats.alerts}
          icon={AlertTriangle}
          status={stats.alerts === 0 ? 'ok' : stats.alerts <= 2 ? 'warn' : 'danger'}
        />
        <KpiSecondary
          label="Horas trabajadas hoy"
          value={loading ? '—' : `${stats.hoursToday}h`}
          icon={Clock}
          status={parseFloat(stats.hoursToday) > 0 ? 'ok' : 'neutral'}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginBottom: 24 }}>
        <KpiSecondary
          label="Turnos programados hoy"
          value={loading ? '—' : stats.shiftsToday}
          icon={Users}
          status={stats.shiftsToday > 0 ? 'ok' : 'neutral'}
        />
        <KpiSecondary
          label="Productos en catálogo"
          value={loading ? '—' : stats.products}
          icon={Package}
          status="neutral"
        />
      </div>

      {/* ── BLOQUE 2: Grid de paneles ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>

        {/* Alertas de stock */}
        <Panel title="Stock crítico" action="Ver inventario" actionHref="/omni/inventory">
          {loading ? (
            <p style={{ fontSize: 12, color: S.textMuted, padding: '12px 0' }}>Cargando...</p>
          ) : alerts.length === 0 ? (
            <div style={{ padding: '16px 0', textAlign: 'center' }}>
              <p style={{ fontSize: 13, color: S.success, fontWeight: 500 }}>✓ Todo en orden</p>
              <p style={{ fontSize: 11, color: S.textMuted, marginTop: 4 }}>No hay alertas de stock activas</p>
            </div>
          ) : (
            alerts.map((a, i) => <AlertRow key={i} alert={a} />)
          )}
        </Panel>

        {/* Movimientos recientes */}
        <Panel title="Últimos movimientos" action="Ver todo" actionHref="/omni/inventory">
          {loading ? (
            <p style={{ fontSize: 12, color: S.textMuted, padding: '12px 0' }}>Cargando...</p>
          ) : recentMovements.length === 0 ? (
            <p style={{ fontSize: 12, color: S.textMuted, padding: '16px 0', textAlign: 'center' }}>Sin movimientos recientes</p>
          ) : (
            recentMovements.map((m, i) => <MovRow key={i} m={m} />)
          )}
        </Panel>

        {/* Fichajes de hoy */}
        <Panel title="Equipo hoy" action="Ver fichajes" actionHref="/omni/timekeeping">
          {loading ? (
            <p style={{ fontSize: 12, color: S.textMuted, padding: '12px 0' }}>Cargando...</p>
          ) : timeRecords.length === 0 ? (
            <p style={{ fontSize: 12, color: S.textMuted, padding: '16px 0', textAlign: 'center' }}>Sin fichajes registrados hoy</p>
          ) : (
            timeRecords.map((r, i) => <TimeRow key={i} r={r} />)
          )}
        </Panel>
      </div>

      {/* ── BLOQUE 3: Gráfico de actividad ── */}
      <div style={{
        background: S.surface,
        border: `1px solid ${S.border}`,
        borderRadius: 12,
        padding: '20px 24px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: S.text }}>Actividad de inventario — últimos 7 días</p>
          <span style={{ fontSize: 11, color: S.textMuted }}>movimientos registrados</span>
        </div>
        <ResponsiveContainer width="100%" height={140}>
          <AreaChart data={weeklyData}>
            <defs>
              <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0A0A0A" stopOpacity={0.10} />
                <stop offset="95%" stopColor="#0A0A0A" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="day"
              tick={{ fontSize: 11, fill: S.textMuted }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 8, border: `1px solid ${S.border}`,
                boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                fontSize: 11, background: S.surface, color: S.text,
              }}
              itemStyle={{ color: S.text }}
              formatter={(v) => [`${v} movs`, '']}
            />
            <Area
              type="monotone"
              dataKey="movs"
              stroke={S.accent}
              strokeWidth={1.5}
              fill="url(#fill)"
              dot={{ r: 3, fill: S.accent, strokeWidth: 0 }}
              activeDot={{ r: 4, fill: S.accent }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}