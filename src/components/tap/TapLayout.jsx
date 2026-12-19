import { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, Package, Calendar, Clock, MessageSquare, ArrowLeft, LogOut, Hourglass } from 'lucide-react';
import { useUserProfile } from '@/lib/useUserProfile';
import { base44 } from '@/api/base44Client';
import StatusScreen from '@/components/shared/StatusScreen';
import CreateBusinessForm from '@/components/shared/CreateBusinessForm';
import { Button } from '@/components/ui/button';

const S = {
  bg: '#F7F7F5',
  surface: '#FFFFFF',
  border: 'rgba(0,0,0,0.08)',
  text: '#0A0A0A',
  textSub: '#6B6B6B',
  textMuted: '#A0A0A0',
  navBg: '#FFFFFF',
  activeText: '#0A0A0A',
  inactiveText: '#BBBBBB',
};

const NAV = [
  { label: 'Inicio', icon: Home, path: '/tap' },
  { label: 'Stock', icon: Package, path: '/tap/inventory' },
  { label: 'Fichaje', icon: Clock, path: '/tap/timekeeping' },
  { label: 'Horario', icon: Calendar, path: '/tap/schedule' },
  { label: 'Chat', icon: MessageSquare, path: '/tap/chat' },
];

export default function TapLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, loading, error, refresh } = useUserProfile();
  const [creatingBusiness, setCreatingBusiness] = useState(false);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', maxWidth: 480, margin: '0 auto', background: S.bg }}>
        {/* Header skeleton */}
        <div style={{ padding: '20px 20px 16px', borderBottom: `1px solid ${S.border}`, background: S.surface }}>
          <div style={{ height: 12, width: 80, background: '#E8E8E8', borderRadius: 4, marginBottom: 8, animation: 'pulse 1.5s ease-in-out infinite' }} />
          <div style={{ height: 20, width: 140, background: '#E8E8E8', borderRadius: 4, animation: 'pulse 1.5s ease-in-out infinite' }} />
        </div>
        <div style={{ flex: 1, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{ height: 80, borderRadius: 10, background: '#EBEBEB', animation: 'pulse 1.5s ease-in-out infinite' }} />
          ))}
        </div>
        <div style={{ height: 60, background: S.navBg, borderTop: `1px solid ${S.border}` }} />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <StatusScreen title="No se pudo cargar tu perfil" message={error?.message || 'Revisa tu conexión e inténtalo de nuevo.'}>
        <Button onClick={refresh}>Reintentar</Button>
      </StatusScreen>
    );
  }

  if (creatingBusiness) {
    return (
      <StatusScreen title="Crea tu negocio" message="Serás el jefe del negocio y podrás invitar a tu equipo.">
        <div className="bg-white border rounded-2xl p-5">
          <CreateBusinessForm onCancel={() => setCreatingBusiness(false)} onCreated={() => navigate('/omni')} />
        </div>
      </StatusScreen>
    );
  }

  const isPending = !profile.primary_business_id;
  if (isPending) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', height: '100vh',
        maxWidth: 480, margin: '0 auto',
        alignItems: 'center', justifyContent: 'center',
        padding: 32, textAlign: 'center', background: S.bg,
        fontFamily: "'Inter', sans-serif",
      }}>
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: '#F0F0EE', border: `1px solid ${S.border}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
        }}>
          <Hourglass style={{ width: 22, height: 22, color: S.text }} />
        </div>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: S.text, fontFamily: "'Space Grotesk', sans-serif", marginBottom: 8 }}>
          ¡Bienvenido/a, {profile.full_name?.split(' ')[0] || 'compañero'}!
        </h2>
        <p style={{ fontSize: 13, color: S.textSub, lineHeight: 1.6, marginBottom: 6 }}>
          Tu cuenta está creada. En cuanto tu jefe te asigne a un negocio y un rol, podrás usar la app.
        </p>
        <p style={{ fontSize: 12, color: S.textMuted, marginBottom: 28 }}>
          Dile a tu responsable que busque tu email{' '}
          <span style={{ color: S.textSub, fontWeight: 500 }}>{profile.user_email}</span> en la sección de Equipo.
        </p>
        <button
          onClick={() => setCreatingBusiness(true)}
          style={{
            fontSize: 13, fontWeight: 600, color: '#FFF', background: S.text,
            border: 'none', borderRadius: 8, padding: '10px 16px', cursor: 'pointer', marginBottom: 16,
          }}
        >
          ¿Eres el dueño? Crea tu negocio
        </button>
        <button
          onClick={() => base44.auth.logout('/')}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            fontSize: 12, color: S.textMuted, background: 'none', border: 'none', cursor: 'pointer',
          }}
        >
          <LogOut style={{ width: 14, height: 14 }} /> Cerrar sesión
        </button>
      </div>
    );
  }

  const firstName = profile?.full_name?.split(' ')[0] || 'equipo';

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100vh',
      maxWidth: 480, margin: '0 auto',
      background: S.bg, fontFamily: "'Inter', sans-serif",
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '18px 20px 14px',
        background: S.surface,
        borderBottom: `1px solid ${S.border}`,
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p style={{ fontSize: 10, color: S.textMuted, fontWeight: 500, letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 2 }}>
              Flowdeck Go
            </p>
            <p style={{ fontSize: 18, fontWeight: 700, color: S.text, fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1.2 }}>
              ¡Hola, {firstName}!
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {(profile?.app_role === 'jefe' || profile?.app_role === 'manager') && (
              <Link
                to="/omni"
                style={{
                  width: 32, height: 32, borderRadius: '50%',
                  background: '#F0F0EE', border: `1px solid ${S.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
                title="Ir a OmniOps"
              >
                <ArrowLeft style={{ width: 14, height: 14, color: S.text }} />
              </Link>
            )}
            <button
              onClick={() => base44.auth.logout('/')}
              style={{
                width: 32, height: 32, borderRadius: '50%',
                background: '#F0F0EE', border: `1px solid ${S.border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer',
              }}
              title="Cerrar sesión"
            >
              <LogOut style={{ width: 14, height: 14, color: S.text }} />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <Outlet context={{ profile, refreshProfile: refresh }} />
      </div>

      {/* Bottom Nav */}
      <nav style={{
        background: S.navBg,
        borderTop: `1px solid ${S.border}`,
        paddingBottom: 4,
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex' }}>
          {NAV.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path} style={{ flex: 1, textDecoration: 'none' }}>
                <div style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                  padding: '10px 0 6px',
                  color: active ? S.activeText : S.inactiveText,
                  cursor: 'pointer',
                  position: 'relative',
                }}>
                  {active && (
                    <div style={{
                      position: 'absolute', top: 0, left: '30%', right: '30%',
                      height: 2, background: S.text, borderRadius: 2,
                    }} />
                  )}
                  <item.icon style={{ width: 18, height: 18, strokeWidth: active ? 2.2 : 1.6 }} />
                  <span style={{ fontSize: 10, fontWeight: active ? 600 : 400 }}>{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}