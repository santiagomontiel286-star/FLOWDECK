import { useCallback, useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

/** Canales válidos (deben coincidir con el enum de base44/entities/Message.jsonc). */
export const CHANNEL_LABELS = {
  general: 'General',
  kitchen: 'Cocina',
  bar: 'Barra',
  management: 'Dirección',
};
export const WORKER_CHANNELS = ['general', 'kitchen', 'bar'];
export const MANAGER_CHANNELS = ['general', 'kitchen', 'bar', 'management'];

const MAX_LENGTH = 2000;

/**
 * Lógica común de los chats (Omni, panel flotante y Tap):
 * carga los últimos 50 mensajes, escucha los nuevos en tiempo real y envía.
 */
export function useChat(bid, channel, { senderName, onIncoming } = {}) {
  const [messages, setMessages] = useState([]);
  const [me, setMe] = useState(null);
  const [sending, setSending] = useState(false);
  const onIncomingRef = useRef(onIncoming);
  onIncomingRef.current = onIncoming;

  useEffect(() => {
    base44.auth.me().then(setMe).catch(() => setMe(null));
  }, []);

  useEffect(() => {
    if (!bid) return undefined;
    let cancelled = false;
    setMessages([]);
    // Los 50 más recientes (orden descendente) y se muestran en orden cronológico.
    base44.entities.Message.filter({ business_id: bid, channel }, '-created_date', 50)
      .then((data) => { if (!cancelled) setMessages([...data].reverse()); })
      .catch(() => { if (!cancelled) setMessages([]); });
    const unsub = base44.entities.Message.subscribe((event) => {
      if (event.type !== 'create') return;
      if (event.data?.business_id !== bid || event.data?.channel !== channel) return;
      const msg = { id: event.id, ...event.data };
      setMessages((prev) => (prev.some((m) => m.id && m.id === msg.id) ? prev : [...prev, msg]));
      onIncomingRef.current?.(msg);
    });
    return () => { cancelled = true; unsub?.(); };
  }, [bid, channel]);

  const send = useCallback(async (text) => {
    const content = String(text || '').trim().slice(0, MAX_LENGTH);
    if (!content || !me || !bid) return false;
    setSending(true);
    try {
      const created = await base44.entities.Message.create({
        sender_email: me.email,
        sender_name: senderName || me.full_name || me.email,
        content,
        channel,
        business_id: bid,
      });
      if (created?.id) {
        setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
      }
      return true;
    } catch (err) {
      toast.error(err?.message || 'No se pudo enviar el mensaje');
      return false;
    } finally {
      setSending(false);
    }
  }, [me, bid, channel, senderName]);

  const isMine = useCallback((m) => !!me && m.sender_email?.toLowerCase() === me.email?.toLowerCase(), [me]);

  return { messages, send, sending, me, isMine };
}
