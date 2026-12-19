import { Link } from 'react-router-dom';
import { Building2, Smartphone, ArrowRight } from 'lucide-react';
import { useState } from 'react';

const S = {
  bg: '#F7F7F5',
  surface: '#FFFFFF',
  border: 'rgba(0,0,0,0.08)',
  borderHover: 'rgba(0,0,0,0.20)',
  text: '#0A0A0A',
  textSub: '#6B6B6B',
  textMuted: '#A0A0A0',
};

function AppCard({ to, icon: Icon, title, desc, tag }) {
  const [hovered, setHovered] = useState(false);
  return (
    <Link to={to} style={{ display: 'block', textDecoration: 'none' }}>
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          background: hovered ? S.surface : S.surface,
          border: `1px solid ${hovered ? S.borderHover : S.border}`,
          borderRadius: 12,
          padding: '24px 22px',
          textAlign: 'left',
          display: 'flex',
          flexDirection: 'column',
          gap: 0,
          cursor: 'pointer',
          transition: 'border-color 0.15s',
          minHeight: 180,
        }}
      >
        {/* Icon */}
        <div style={{
          width: 40, height: 40,
          background: '#F0F0EE',
          borderRadius: 8,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: 16,
          flexShrink: 0,
        }}>
          <Icon style={{ width: 18, height: 18, color: S.text }} />
        </div>

        {/* Tag */}
        <span style={{
          fontSize: 10, fontWeight: 600, letterSpacing: '0.06em',
          color: S.textMuted, textTransform: 'uppercase', marginBottom: 6,
        }}>{tag}</span>

        {/* Title */}
        <p style={{ color: S.text, fontSize: 15, fontWeight: 600, marginBottom: 6, fontFamily: "'Space Grotesk', sans-serif" }}>
          {title}
        </p>
        <p style={{ color: S.textSub, fontSize: 12, lineHeight: 1.6, flex: 1 }}>
          {desc}
        </p>

        {/* CTA */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 4,
          marginTop: 18, color: S.text, fontSize: 12, fontWeight: 500,
        }}>
          Acceder <ArrowRight style={{ width: 12, height: 12 }} />
        </div>
      </div>
    </Link>
  );
}

export default function Landing() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: S.bg,
      fontFamily: "'Inter', sans-serif",
    }}>
      {/* Top bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '18px 32px',
        borderBottom: `1px solid ${S.border}`,
        background: S.surface,
      }}>
        <div style={{
          width: 24, height: 24, borderRadius: 5, background: S.text,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none">
            <rect x="1" y="1" width="6" height="6" rx="1" fill="#FFF" opacity="0.85" />
            <rect x="9" y="1" width="6" height="6" rx="1" fill="#FFF" opacity="0.40" />
            <rect x="1" y="9" width="6" height="6" rx="1" fill="#FFF" opacity="0.40" />
            <rect x="9" y="9" width="6" height="6" rx="1" fill="#FFF" opacity="0.85" />
          </svg>
        </div>
        <span style={{ fontSize: 13, fontWeight: 600, color: S.text, letterSpacing: '0.05em', fontFamily: "'Space Grotesk', sans-serif" }}>
          FLOWDECK
        </span>
      </div>

      {/* Center */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 24px',
      }}>
        <div style={{ width: '100%', maxWidth: 520 }}>
          {/* Heading */}
          <div style={{ marginBottom: 32, textAlign: 'center' }}>
            <p style={{ fontSize: 11, color: S.textMuted, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>
              Selecciona tu espacio de trabajo
            </p>
            <h1 style={{
              fontSize: 28, fontWeight: 700, color: S.text,
              fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.02em',
              lineHeight: 1.2,
            }}>
              ¿Desde dónde accedes?
            </h1>
          </div>

          {/* Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <AppCard
              to="/omni"
              icon={Building2}
              tag="Gestión"
              title="Flowdeck Ops"
              desc="Panel de control para managers y jefes de negocio"
            />
            <AppCard
              to="/tap"
              icon={Smartphone}
              tag="Equipo"
              title="Flowdeck Go"
              desc="App para el equipo en sala, cocina y almacén"
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{
        padding: '14px 0',
        textAlign: 'center',
        borderTop: `1px solid ${S.border}`,
      }}>
        <p style={{ color: S.textMuted, fontSize: 10, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          flowdeck · restauración
        </p>
      </div>
    </div>
  );
}