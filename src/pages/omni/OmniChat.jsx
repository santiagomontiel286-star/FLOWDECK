import { parseServerDate } from '@/lib/dates';
import { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useChat, MANAGER_CHANNELS as CHANNELS, CHANNEL_LABELS } from '@/lib/useChat';
import { useI18n } from '@/lib/i18nContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Send } from 'lucide-react';
import { format } from 'date-fns';

export default function OmniChat() {
  const { t } = useI18n();
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const [channel, setChannel] = useState('general');
  const [text, setText] = useState('');
  const bottomRef = useRef(null);
  const { messages, send, sending, isMine } = useChat(bid, channel, { senderName: profile?.full_name });

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendMessage = async () => {
    if (sending) return;
    if (await send(text)) setText('');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-2rem)] p-6 md:p-8 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-space font-bold">{t('chat')}</h1>
        <Select value={channel} onValueChange={setChannel}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            {CHANNELS.map(c => <SelectItem key={c} value={c}>#{CHANNEL_LABELS[c] || c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="flex-1 overflow-y-auto bg-muted/30 rounded-xl p-4 space-y-3">
        {messages.map((m, i) => {
          const isMe = isMine(m);
          return (
            <div key={m.id || i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2 ${isMe ? 'bg-primary text-primary-foreground' : 'bg-card border border-border'}`}>
                {!isMe && <p className="text-xs font-semibold mb-0.5 opacity-70">{m.sender_name}</p>}
                <p className="text-sm">{m.content}</p>
                <p className={`text-[10px] mt-1 ${isMe ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
                  {parseServerDate(m.created_date) ? format(parseServerDate(m.created_date), 'HH:mm') : ''}
                </p>
              </div>
            </div>
          );
        })}
        {messages.length === 0 && <p className="text-sm text-muted-foreground text-center py-12">Sin mensajes en #{CHANNEL_LABELS[channel] || channel}</p>}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2">
        <Input
          placeholder={t('sendMessage')}
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
          className="flex-1"
        />
        <Button onClick={sendMessage} disabled={!text.trim() || sending}>
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}