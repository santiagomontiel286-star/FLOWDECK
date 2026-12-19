import { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Send } from 'lucide-react';
import { format } from 'date-fns';

const S = {
  bg: '#F7F7F5',
  surface: '#FFFFFF',
  border: 'rgba(0,0,0,0.08)',
  text: '#0A0A0A',
  textSub: '#6B6B6B',
  textMuted: '#A0A0A0',
};

const CHANNELS = ['general', 'cocina', 'barra'];

export default function TapChat() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const [messages, setMessages] = useState([]);
  const [channel, setChannel] = useState('general');
  const [text, setText] = useState('');
  const [user, setUser] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => { base44.auth.me().then(setUser); }, []);

  useEffect(() => {
    if (!bid) return;
    base44.entities.Message.filter({ business_id: bid, channel }, 'created_date', 50).then(setMessages);
    const unsub = base44.entities.Message.subscribe((event) => {
      if (event.data?.business_id !== bid || event.data?.channel !== channel) return;
      if (event.type === 'create') setMessages(prev => [...prev, event.data]);
    });
    return unsub;
  }, [bid, channel]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async () => {
    if (!text.trim() || !user) return;
    await base44.entities.Message.create({
      sender_email: user.email,
      sender_name: profile?.full_name || user.email,
      content: text.trim(),
      channel, business_id: bid,
    });
    setText('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', fontFamily: "'Inter', sans-serif" }}>

      {/* Channel tabs */}
      <div style={{
        display: 'flex', gap: 6, padding: '12px 16px 10px',
        background: S.surface, borderBottom: `1px solid ${S.border}`, flexShrink: 0,
      }}>
        {CHANNELS.map(c => (
          <button
            key={c}
            onClick={() => setChannel(c)}
            style={{
              padding: '5px 12px', borderRadius: 99, fontSize: 11, fontWeight: 600,
              cursor: 'pointer', transition: 'all 0.15s',
              background: channel === c ? S.text : 'transparent',
              color: channel === c ? '#FFF' : S.textMuted,
              border: `1px solid ${channel === c ? 'transparent' : S.border}`,
            }}
          >
            #{c}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {messages.length === 0 && (
          <p style={{ fontSize: 13, color: S.textMuted, textAlign: 'center', padding: '48px 0' }}>
            Sin mensajes en #{channel}
          </p>
        )}
        {messages.map((m, i) => {
          const isMe = m.sender_email === user?.email;
          return (
            <div key={i} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
              <div style={{
                maxWidth: '78%', borderRadius: 14,
                padding: '9px 13px',
                background: isMe ? S.text : S.surface,
                border: isMe ? 'none' : `1px solid ${S.border}`,
              }}>
                {!isMe && (
                  <p style={{ fontSize: 9, fontWeight: 700, color: S.textSub, marginBottom: 3, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    {m.sender_name}
                  </p>
                )}
                <p style={{ fontSize: 13, lineHeight: 1.5, color: isMe ? '#FFF' : S.text }}>{m.content}</p>
                <p style={{ fontSize: 9, marginTop: 4, color: isMe ? 'rgba(255,255,255,0.40)' : S.textMuted }}>
                  {m.created_date ? format(new Date(m.created_date), 'HH:mm') : ''}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        display: 'flex', gap: 8, padding: '10px 16px 12px',
        background: S.surface, borderTop: `1px solid ${S.border}`, flexShrink: 0,
      }}>
        <input
          style={{
            flex: 1, height: 38, padding: '0 12px', borderRadius: 8,
            background: S.bg, border: `1px solid ${S.border}`,
            fontSize: 13, color: S.text, outline: 'none',
            fontFamily: "'Inter', sans-serif",
          }}
          placeholder="Escribe un mensaje..."
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
        />
        <button
          onClick={send}
          disabled={!text.trim()}
          style={{
            width: 38, height: 38, borderRadius: 8, flexShrink: 0,
            background: text.trim() ? S.text : '#E8E8E8',
            border: 'none', cursor: text.trim() ? 'pointer' : 'not-allowed',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'background 0.15s',
          }}
        >
          <Send style={{ width: 15, height: 15, color: text.trim() ? '#FFF' : S.textMuted }} />
        </button>
      </div>
    </div>
  );
}