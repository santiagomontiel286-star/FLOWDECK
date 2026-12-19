import { parseServerDate } from '@/lib/dates';
import { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useChat, WORKER_CHANNELS, MANAGER_CHANNELS, CHANNEL_LABELS } from '@/lib/useChat';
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

export default function TapChat() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const [channel, setChannel] = useState('general');
  const [text, setText] = useState('');
  const bottomRef = useRef(null);
  const CHANNELS = ['jefe', 'manager'].includes(profile?.app_role) ? MANAGER_CHANNELS : WORKER_CHANNELS;
  const { messages, send: sendChat, sending, isMine } = useChat(bid, channel, { senderName: profile?.full_name });

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async () => {
    if (sending) return;
    if (await sendChat(text)) setText('');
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
            #{CHANNEL_LABELS[c] || c}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {messages.length === 0 && (
          <p style={{ fontSize: 13, color: S.textMuted, textAlign: 'center', padding: '48px 0' }}>
            Sin mensajes en #{CHANNEL_LABELS[channel] || channel}
          </p>
        )}
        {messages.map((m, i) => {
          const isMe = isMine(m);
          return (
            <div key={m.id || i} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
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
                  {parseServerDate(m.created_date) ? format(parseServerDate(m.created_date), 'HH:mm') : ''}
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
          disabled={!text.trim() || sending}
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