import { useOutletContext } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Phone, Mail, LogOut, Briefcase } from 'lucide-react';

const S = {
  bg: '#F7F7F5',
  surface: '#FFFFFF',
  border: 'rgba(0,0,0,0.08)',
  text: '#0A0A0A',
  textSub: '#6B6B6B',
  textMuted: '#A0A0A0',
};

const roleLabel = { jefe: 'Jefe / Propietario', manager: 'Manager', trabajador: 'Trabajador' };

export default function TapProfile() {
  const { profile } = useOutletContext();

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map(n => n[0]).slice(0, 2).join('')
    : 'T';

  return (
    <div style={{ padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 28, fontFamily: "'Inter', sans-serif" }}>

      {/* Avatar section */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 12, gap: 10 }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%',
          background: S.text,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: 2,
        }}>
          <span style={{ color: '#FFF', fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 26 }}>
            {initials}
          </span>
        </div>
        <p style={{ fontSize: 17, fontWeight: 700, color: S.text, fontFamily: "'Space Grotesk', sans-serif" }}>
          {profile?.full_name || '—'}
        </p>
        <span style={{
          fontSize: 11, fontWeight: 500, padding: '3px 12px', borderRadius: 99,
          background: '#F0F0EE', color: S.textSub,
          border: `1px solid ${S.border}`,
        }}>
          {roleLabel[profile?.app_role] || profile?.app_role || '—'}
        </span>
      </div>

      {/* Info rows */}
      <div style={{ background: S.surface, border: `1px solid ${S.border}`, borderRadius: 12, overflow: 'hidden' }}>
        {[
          { icon: Mail, label: 'Email', value: profile?.user_email },
          { icon: Phone, label: 'Teléfono', value: profile?.phone || '—' },
          { icon: Briefcase, label: 'Negocio principal', value: profile?.primary_business_id || '—' },
        ].map((row, i, arr) => (
          <div
            key={row.label}
            style={{
              display: 'flex', alignItems: 'center', gap: 14,
              padding: '13px 16px',
              borderBottom: i < arr.length - 1 ? `1px solid ${S.border}` : 'none',
            }}
          >
            <div style={{
              width: 34, height: 34, borderRadius: 8,
              background: '#F0F0EE',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <row.icon style={{ width: 15, height: 15, color: S.textSub }} />
            </div>
            <div>
              <p style={{ fontSize: 10, color: S.textMuted, marginBottom: 2 }}>{row.label}</p>
              <p style={{ fontSize: 13, fontWeight: 500, color: S.text, wordBreak: 'break-all' }}>{row.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Logout */}
      <button
        onClick={() => base44.auth.logout('/')}
        style={{
          width: '100%', height: 40, borderRadius: 8,
          background: 'transparent',
          border: `1px solid rgba(220,38,38,0.20)`,
          color: '#DC2626', fontSize: 13, fontWeight: 500,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          cursor: 'pointer', fontFamily: "'Inter', sans-serif",
        }}
      >
        <LogOut style={{ width: 14, height: 14 }} />
        Cerrar sesión
      </button>
    </div>
  );
}