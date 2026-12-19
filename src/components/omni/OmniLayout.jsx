import { Link, Outlet } from 'react-router-dom';
import OmniSidebar from './OmniSidebar';
import { useUserProfile } from '@/lib/useUserProfile';
import { canAccessOmni } from '@/lib/roles';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import NotificationBell from '@/components/shared/NotificationBell';
import OmniChatPanel from '@/components/omni/OmniChatPanel';
import StatusScreen, { Spinner } from '@/components/shared/StatusScreen';
import CreateBusinessForm from '@/components/shared/CreateBusinessForm';
import { Button } from '@/components/ui/button';

export default function OmniLayout() {
  const { profile, loading, error, refresh } = useUserProfile();
  const [alerts, setAlerts] = useState(0);
  const [businessName, setBusinessName] = useState('');
  const bid = profile?.primary_business_id;

  useEffect(() => {
    if (!bid) return;
    let cancelled = false;
    Promise.all([
      base44.entities.StockAlert.filter({ business_id: bid, status: 'activa' }),
      base44.entities.Business.filter({ id: bid }),
    ]).then(([alertData, bizData]) => {
      if (cancelled) return;
      setAlerts(alertData.length);
      setBusinessName(bizData[0]?.name || '');
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [bid]);

  if (loading) return <Spinner />;

  if (error || !profile) {
    return (
      <StatusScreen title="No se pudo cargar tu perfil" message={error?.message || 'Revisa tu conexión e inténtalo de nuevo.'}>
        <Button onClick={refresh}>Reintentar</Button>
      </StatusScreen>
    );
  }

  if (!canAccessOmni(profile.app_role)) {
    return (
      <StatusScreen title="Acceso restringido" message="Esta sección es solo para Managers y Jefes.">
        <Link to="/tap" style={{ fontSize: 13, color: '#0A0A0A', fontWeight: 500, borderBottom: '1px solid #0A0A0A' }}>
          Ir a Flowdeck Go →
        </Link>
      </StatusScreen>
    );
  }

  if (!bid) {
    return (
      <StatusScreen title="Crea tu primer negocio" message="Todavía no tienes ningún negocio asignado. Crea uno para empezar a usar OmniOps.">
        <div className="bg-white border rounded-2xl p-5">
          <CreateBusinessForm />
        </div>
      </StatusScreen>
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
        <Outlet context={{ profile, alerts, refreshProfile: refresh }} />
      </main>
      <OmniChatPanel profile={profile} />
    </div>
  );
}