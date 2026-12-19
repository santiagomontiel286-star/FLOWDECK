import { Outlet } from 'react-router-dom';
import OmniSidebar from './OmniSidebar';
import { useUserProfile } from '@/lib/useUserProfile';
import { canAccessOmni } from '@/lib/roles';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import NotificationBell from '@/components/shared/NotificationBell';
import OmniChatPanel from '@/components/omni/OmniChatPanel';

export default function OmniLayout() {
  const { profile, loading } = useUserProfile();
  const [alerts, setAlerts] = useState(0);
  const [businessName, setBusinessName] = useState('');

  useEffect(() => {
    if (!profile?.primary_business_id) return;
    Promise.all([
      base44.entities.StockAlert.filter({ business_id: profile.primary_business_id, status: 'activa' }),
      base44.entities.Business.filter({ id: profile.primary_business_id }),
    ]).then(([alertData, bizData]) => {
      setAlerts(alertData.length);
      if (bizData[0]?.name) setBusinessName(bizData[0].name);
    });
  }, [profile]);

  if (loading) {
    return (
      <div style={{
        position: 'fixed', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#F7F7F5',
      }}>
        <div style={{
          width: 24, height: 24, borderRadius: '50%',
          border: '2px solid rgba(0,0,0,0.08)',
          borderTopColor: '#0A0A0A',
          animation: 'spin 0.7s linear infinite',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!loading && profile && !canAccessOmni(profile.app_role)) {
    return (
      <div style={{
        position: 'fixed', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#F7F7F5',
      }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 20, fontWeight: 700, color: '#0A0A0A', fontFamily: "'Space Grotesk', sans-serif" }}>Acceso restringido</p>
          <p style={{ marginTop: 8, fontSize: 14, color: '#6B6B6B' }}>Esta sección es solo para Managers y Jefes.</p>
          <a href="/tap" style={{ marginTop: 16, display: 'inline-block', fontSize: 13, color: '#0A0A0A', fontWeight: 500, borderBottom: '1px solid #0A0A0A' }}>
            Ir a Flowdeck Go →
          </a>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#F7F7F5' }}>
      <OmniSidebar profile={profile} alerts={alerts} businessName={businessName} />
      <main style={{ flex: 1, overflowY: 'auto', position: 'relative' }}>
        {/* Topbar */}
        <div style={{
          position: 'sticky', top: 0, zIndex: 10,
          display: 'flex', justifyContent: 'flex-end',
          padding: '10px 24px',
          background: '#F7F7F5',
          borderBottom: '1px solid rgba(0,0,0,0.06)',
        }}>
          <NotificationBell />
        </div>
        <Outlet context={{ profile, alerts }} />
      </main>
      <OmniChatPanel profile={profile} />
    </div>
  );
}