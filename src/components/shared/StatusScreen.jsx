/** Pantalla centrada para estados de carga, error o acceso. */
export function Spinner() {
  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F7F7F5' }}>
      <div style={{
        width: 24, height: 24, borderRadius: '50%',
        border: '2px solid rgba(0,0,0,0.08)', borderTopColor: '#0A0A0A',
        animation: 'fd-spin 0.7s linear infinite',
      }} />
      <style>{'@keyframes fd-spin { to { transform: rotate(360deg); } }'}</style>
    </div>
  );
}

export default function StatusScreen({ title, message, children }) {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#F7F7F5', padding: 24, fontFamily: "'Inter', sans-serif",
    }}>
      <div style={{ textAlign: 'center', maxWidth: 420, width: '100%' }}>
        <p style={{ fontSize: 20, fontWeight: 700, color: '#0A0A0A', fontFamily: "'Space Grotesk', sans-serif" }}>{title}</p>
        {message && <p style={{ marginTop: 8, fontSize: 14, color: '#6B6B6B', lineHeight: 1.6 }}>{message}</p>}
        {children && <div style={{ marginTop: 20 }}>{children}</div>}
      </div>
    </div>
  );
}
