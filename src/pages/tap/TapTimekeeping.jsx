import { useOutletContext } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Clock, LogIn, LogOut, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const S = {
  bg: '#F7F7F5',
  surface: '#FFFFFF',
  border: 'rgba(0,0,0,0.08)',
  text: '#0A0A0A',
  textSub: '#6B6B6B',
  textMuted: '#A0A0A0',
  success: '#16A34A',
  successBg: '#F0FDF4',
  successBorder: 'rgba(22,163,74,0.15)',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
};

export default function TapTimekeeping() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const email = profile?.user_email;

  const [activeRecord, setActiveRecord] = useState(null);
  const [todayRecords, setTodayRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [elapsed, setElapsed] = useState('00:00:00');

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (!bid || !email) return;
    Promise.all([
      base44.entities.TimeRecord.filter({ business_id: bid, employee_email: email, date: today }),
      base44.entities.TimeRecord.filter({ business_id: bid, employee_email: email, status: 'activo' }),
    ]).then(([todayData, allActive]) => {
      const active = allActive[0] || todayData.find(r => r.status === 'activo') || null;
      setTodayRecords(todayData);
      setActiveRecord(active);
      setLoading(false);
    });
  }, [bid, email]);

  useEffect(() => {
    if (!bid || !email) return;
    const unsub = base44.entities.TimeRecord.subscribe((event) => {
      if (event.data?.employee_email !== email) return;
      if (event.type === 'update') {
        setTodayRecords(prev => prev.map(r => r.id === event.id ? event.data : r));
        setActiveRecord(prev => {
          if (prev?.id === event.id) return event.data.status === 'activo' ? event.data : null;
          return prev;
        });
      } else if (event.type === 'create' && event.data?.date === today) {
        setTodayRecords(prev => prev.some(r => r.id === event.id) ? prev : [event.data, ...prev]);
      }
    });
    return unsub;
  }, [bid, email]);

  useEffect(() => {
    if (!activeRecord?.check_in) return;
    const interval = setInterval(() => {
      const diff = Date.now() - new Date(activeRecord.check_in).getTime();
      const h = Math.floor(diff / 3600000).toString().padStart(2, '0');
      const m = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
      const s = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
      setElapsed(`${h}:${m}:${s}`);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeRecord]);

  const handleCheckIn = async () => {
    if (!bid) { toast.error('Sin negocio asignado. Contacta con tu responsable.'); return; }
    if (!email) { toast.error('Error de sesión. Cierra sesión y vuelve a entrar.'); return; }
    setWorking(true);
    const checkIn = new Date().toISOString();
    const newRecord = await base44.entities.TimeRecord.create({
      business_id: bid, employee_email: email,
      employee_name: profile?.full_name || email,
      date: today, check_in: checkIn, status: 'activo',
    });
    setActiveRecord(newRecord);
    setTodayRecords(prev => [newRecord, ...prev]);
    toast.success('¡Entrada registrada!');
    setWorking(false);
  };

  const handleCheckOut = async () => {
    if (!activeRecord) return;
    setWorking(true);
    const checkOut = new Date().toISOString();
    const totalHours = parseFloat(((Date.now() - new Date(activeRecord.check_in).getTime()) / 3600000).toFixed(2));
    await base44.entities.TimeRecord.update(activeRecord.id, { check_out: checkOut, total_hours: totalHours, status: 'completado' });
    const completedRecord = { ...activeRecord, check_out: checkOut, total_hours: totalHours, status: 'completado' };
    setActiveRecord(null);
    setTodayRecords(prev => prev.map(r => r.id === activeRecord.id ? completedRecord : r));
    toast.success('¡Salida registrada!');
    setWorking(false);
  };

  const dateLabel = format(new Date(), "EEEE d 'de' MMMM", { locale: es });

  return (
    <div style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 24, fontFamily: "'Inter', sans-serif" }}>

      {/* Date + time header */}
      <div style={{ textAlign: 'center', paddingTop: 8 }}>
        <p style={{ fontSize: 11, color: S.textMuted, textTransform: 'capitalize', letterSpacing: '0.05em', marginBottom: 6 }}>
          {dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}
        </p>
        <p style={{ fontSize: 40, fontWeight: 700, color: S.text, fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1 }}>
          {format(new Date(), 'HH:mm')}
        </p>
      </div>

      {/* Status card */}
      {!loading && (
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          style={{
            background: activeRecord ? S.text : S.surface,
            border: `1px solid ${activeRecord ? 'transparent' : S.border}`,
            borderRadius: 16,
            padding: '28px 24px',
            textAlign: 'center',
          }}
        >
          {activeRecord ? (
            <>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#4ADE80', margin: '0 auto 14px', boxShadow: '0 0 0 4px rgba(74,222,128,0.20)' }} />
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', marginBottom: 6 }}>Tiempo trabajado</p>
              <p style={{ fontSize: 44, fontWeight: 700, color: '#FFFFFF', fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.02em' }}>{elapsed}</p>
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.40)', marginTop: 8 }}>
                Entrada: {format(new Date(activeRecord.check_in), 'HH:mm')}
              </p>
            </>
          ) : todayRecords.length > 0 ? (
            <>
              <CheckCircle2 style={{ width: 36, height: 36, color: S.success, margin: '0 auto 12px' }} />
              <p style={{ fontSize: 14, fontWeight: 600, color: S.text }}>Jornada registrada</p>
              <p style={{ fontSize: 12, color: S.textMuted, marginTop: 4 }}>
                {todayRecords[0]?.check_in ? format(new Date(todayRecords[0].check_in), 'HH:mm') : '—'}
                {' → '}
                {todayRecords[0]?.check_out ? format(new Date(todayRecords[0].check_out), 'HH:mm') : '—'}
              </p>
              {todayRecords[0]?.total_hours && (
                <p style={{ fontSize: 12, color: S.success, marginTop: 4, fontWeight: 500 }}>
                  {todayRecords[0].total_hours.toFixed(2)}h trabajadas
                </p>
              )}
            </>
          ) : (
            <>
              <Clock style={{ width: 36, height: 36, color: S.textMuted, margin: '0 auto 12px' }} />
              <p style={{ fontSize: 14, fontWeight: 500, color: S.textSub }}>Sin fichaje activo</p>
            </>
          )}
        </motion.div>
      )}

      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
          <div style={{ width: 28, height: 28, border: '3px solid rgba(0,0,0,0.08)', borderTopColor: S.text, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      )}

      {/* Big CTA button */}
      {!loading && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <button
            onClick={activeRecord ? handleCheckOut : handleCheckIn}
            disabled={working}
            style={{
              width: 160, height: 160, borderRadius: '50%',
              background: activeRecord ? S.dangerBg : S.text,
              border: `1px solid ${activeRecord ? 'rgba(220,38,38,0.20)' : 'transparent'}`,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
              cursor: working ? 'not-allowed' : 'pointer',
              transition: 'opacity 0.15s, transform 0.1s',
              opacity: working ? 0.6 : 1,
            }}
            onMouseDown={e => { if (!working) e.currentTarget.style.transform = 'scale(0.96)'; }}
            onMouseUp={e => { e.currentTarget.style.transform = 'scale(1)'; }}
          >
            {working ? (
              <div style={{ width: 28, height: 28, border: `3px solid ${activeRecord ? 'rgba(220,38,38,0.20)' : 'rgba(255,255,255,0.20)'}`, borderTopColor: activeRecord ? S.danger : '#FFF', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            ) : activeRecord ? (
              <>
                <LogOut style={{ width: 30, height: 30, color: S.danger }} />
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 16, color: S.danger }}>SALIDA</span>
              </>
            ) : (
              <>
                <LogIn style={{ width: 30, height: 30, color: '#FFFFFF' }} />
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 16, color: '#FFFFFF' }}>ENTRADA</span>
              </>
            )}
          </button>
          <p style={{ fontSize: 11, color: S.textMuted }}>
            {activeRecord ? 'Pulsa para registrar tu salida' : 'Pulsa para registrar tu entrada'}
          </p>
        </div>
      )}

      {/* Today's records */}
      {todayRecords.length > 0 && (
        <div>
          <p style={{ fontSize: 10, fontWeight: 600, color: S.textMuted, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>
            Registros de hoy
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {todayRecords.map(r => (
              <div key={r.id} style={{
                background: S.surface, border: `1px solid ${S.border}`,
                borderRadius: 10, padding: '12px 14px',
                display: 'flex', alignItems: 'center', gap: 12,
              }}>
                <CheckCircle2 style={{ width: 16, height: 16, flexShrink: 0, color: r.status === 'completado' ? S.success : '#F59E0B' }} />
                <div>
                  <p style={{ fontSize: 13, fontWeight: 500, color: S.text }}>
                    {r.check_in ? format(new Date(r.check_in), 'HH:mm') : '—'}
                    {' → '}
                    {r.check_out ? format(new Date(r.check_out), 'HH:mm') : 'En curso'}
                  </p>
                  {r.total_hours && (
                    <p style={{ fontSize: 11, color: S.textMuted }}>{r.total_hours.toFixed(2)}h trabajadas</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}