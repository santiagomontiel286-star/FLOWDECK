import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Package, Users, Calendar, Clock,
  LogOut, Network, DollarSign, Banknote, CalendarCheck,
  ClipboardList, BarChart3, ChevronRight, Truck, Bot,
  MessageSquare, ChevronLeft,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useState } from 'react';

// ── Design tokens ──────────────────────────────────────────────────────────────
const S = {
  bg: '#FFFFFF',
  border: 'rgba(0,0,0,0.08)',
  text: '#0A0A0A',
  textSub: '#6B6B6B',
  textMuted: '#A0A0A0',
  activeText: '#0A0A0A',
  activeBg: '#F0F0EE',
  hoverBg: '#F7F7F5',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
};

const NAV_GROUPS = [
  {
    label: null,
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/omni' },
    ],
  },
  {
    label: 'Operaciones',
    items: [
      { label: 'Inventario', icon: Package, path: '/omni/inventory', alertKey: true },
      { label: 'Proveedores', icon: Truck, path: '/omni/suppliers' },
      { label: 'Horarios', icon: Calendar, path: '/omni/schedules' },
      { label: 'Fichajes', icon: Clock, path: '/omni/timekeeping' },
      { label: 'Reservas', icon: CalendarCheck, path: '/omni/reservations' },
    ],
  },
  {
    label: 'Equipo',
    items: [
      { label: 'Equipo', icon: Users, path: '/omni/team' },
      { label: 'Tareas', icon: ClipboardList, path: '/omni/tasks' },
      { label: 'Chat', icon: MessageSquare, path: '/omni/chat' },
    ],
  },
  {
    label: 'Finanzas',
    items: [
      { label: 'Finanzas', icon: DollarSign, path: '/omni/finance' },
      { label: 'Caja & POS', icon: Banknote, path: '/omni/cash-control' },
      { label: 'Analíticas', icon: BarChart3, path: '/omni/analytics' },
    ],
  },
  {
    label: 'Red',
    items: [
      { label: 'Red de Negocios', icon: Network, path: '/omni/network' },
    ],
  },
  {
    label: 'Inteligencia',
    items: [
      { label: 'Inventory Advisor', icon: Bot, path: '/omni/inventory-advisor', beta: true },
    ],
  },
];

function NavItem({ item, alerts, collapsed }) {
  const location = useLocation();
  const active = location.pathname === item.path || (item.path !== '/omni' && location.pathname.startsWith(item.path));
  const alertCount = item.alertKey ? alerts : 0;

  return (
    <Link to={item.path} style={{ display: 'block', textDecoration: 'none' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: collapsed ? 0 : 8,
        padding: collapsed ? '7px' : '6px 10px',
        borderRadius: 7,
        cursor: 'pointer',
        background: active ? S.activeBg : 'transparent',
        justifyContent: collapsed ? 'center' : 'flex-start',
        position: 'relative',
        transition: 'background 0.1s',
      }}
        onMouseEnter={e => { if (!active) e.currentTarget.style.background = S.hoverBg; }}
        onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}
      >
        {/* Active indicator */}
        {active && (
          <div style={{
            position: 'absolute', left: 0, top: '20%', bottom: '20%',
            width: 2, borderRadius: 2, background: S.text,
          }} />
        )}
        <item.icon style={{
          width: 15, height: 15, flexShrink: 0,
          color: active ? S.activeText : S.textMuted,
        }} />
        {!collapsed && (
          <>
            <span style={{
              fontSize: 13, fontWeight: active ? 500 : 400,
              color: active ? S.activeText : S.textSub,
              flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}>
              {item.label}
            </span>
            {item.beta && (
              <span style={{
                fontSize: 9, fontWeight: 600, letterSpacing: '0.04em',
                background: '#F0F0EE', color: S.textSub,
                borderRadius: 3, padding: '1px 5px',
              }}>BETA</span>
            )}
            {alertCount > 0 && (
              <span style={{
                fontSize: 10, fontWeight: 600,
                background: S.dangerBg, color: S.danger,
                borderRadius: 4, padding: '1px 6px',
              }}>{alertCount}</span>
            )}
          </>
        )}
        {collapsed && alertCount > 0 && (
          <div style={{
            position: 'absolute', top: 4, right: 4,
            width: 6, height: 6, borderRadius: '50%', background: S.danger,
          }} />
        )}
      </div>
    </Link>
  );
}

function NavGroup({ group, alerts, collapsed }) {
  const [open, setOpen] = useState(true);

  if (collapsed) {
    return (
      <div style={{ marginBottom: 4 }}>
        {group.items.map(item => (
          <NavItem key={item.path} item={item} alerts={alerts} collapsed={collapsed} />
        ))}
      </div>
    );
  }

  return (
    <div style={{ marginBottom: 2 }}>
      {group.label && (
        <button
          onClick={() => setOpen(o => !o)}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 5,
            padding: '4px 10px', background: 'transparent', border: 'none', cursor: 'pointer',
            color: S.textMuted, fontSize: 10, fontWeight: 600,
            letterSpacing: '0.07em', textTransform: 'uppercase',
            marginBottom: 2,
          }}
        >
          <ChevronRight style={{ width: 10, height: 10, transform: open ? 'rotate(90deg)' : 'rotate(0)', transition: 'transform 0.15s' }} />
          {group.label}
        </button>
      )}
      {(open || !group.label) && (
        <div>
          {group.items.map(item => (
            <NavItem key={item.path} item={item} alerts={alerts} collapsed={collapsed} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function OmniSidebar({ profile, alerts = 0, businessName = '' }) {
  const [collapsed, setCollapsed] = useState(false);

  const userName = profile?.full_name || 'Usuario';
  const initials = userName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const roleLabel = { jefe: 'Jefe', manager: 'Manager', trabajador: 'Trabajador' }[profile?.app_role] || 'Usuario';

  return (
    <aside style={{
      width: collapsed ? 52 : 220,
      minWidth: collapsed ? 52 : 220,
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: S.bg,
      borderRight: `1px solid ${S.border}`,
      transition: 'width 0.2s, min-width 0.2s',
      overflow: 'hidden',
    }}>

      {/* Brand */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: collapsed ? '18px 12px' : '18px 16px',
        borderBottom: `1px solid ${S.border}`,
        justifyContent: collapsed ? 'center' : 'flex-start',
        flexShrink: 0,
      }}>
        {/* Logo mark */}
        <div style={{
          width: 26, height: 26, borderRadius: 6, flexShrink: 0,
          background: S.text, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none">
            <rect x="1" y="1" width="6" height="6" rx="1" fill="#FFF" opacity="0.85" />
            <rect x="9" y="1" width="6" height="6" rx="1" fill="#FFF" opacity="0.40" />
            <rect x="1" y="9" width="6" height="6" rx="1" fill="#FFF" opacity="0.40" />
            <rect x="9" y="9" width="6" height="6" rx="1" fill="#FFF" opacity="0.85" />
          </svg>
        </div>
        {!collapsed && (
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: S.text, letterSpacing: '0.04em' }}>FLOWDECK</p>
            <p style={{ fontSize: 10, color: S.textMuted, marginTop: 1 }}>
              {businessName || 'Ops'}
            </p>
          </div>
        )}
        <button
          onClick={() => setCollapsed(c => !c)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: S.textMuted, padding: 2, flexShrink: 0 }}
        >
          <ChevronLeft style={{ width: 14, height: 14, transform: collapsed ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
        </button>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: collapsed ? '10px 6px' : '10px 8px' }}>
        {NAV_GROUPS.map((group, i) => (
          <div key={i} style={{ marginBottom: 8 }}>
            <NavGroup group={group} alerts={alerts} collapsed={collapsed} />
            {i < NAV_GROUPS.length - 1 && i !== 0 && (
              <div style={{ height: 1, background: S.border, margin: '8px 4px' }} />
            )}
          </div>
        ))}
      </nav>

      {/* Footer / User */}
      <div style={{
        borderTop: `1px solid ${S.border}`,
        padding: collapsed ? '12px 6px' : '12px 12px',
        display: 'flex', alignItems: 'center', gap: 10,
        justifyContent: collapsed ? 'center' : 'flex-start',
        flexShrink: 0,
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: '50%',
          background: S.text, color: '#FFF',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 10, fontWeight: 700, flexShrink: 0,
        }}>
          {initials}
        </div>
        {!collapsed && (
          <>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 12, fontWeight: 500, color: S.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{userName}</p>
              <p style={{ fontSize: 10, color: S.textMuted }}>{roleLabel}</p>
            </div>
            <button
              onClick={() => base44.auth.logout()}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: S.textMuted, padding: 4 }}
              title="Cerrar sesión"
            >
              <LogOut style={{ width: 13, height: 13 }} />
            </button>
          </>
        )}
      </div>
    </aside>
  );
}