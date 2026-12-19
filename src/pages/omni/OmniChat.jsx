import { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useI18n } from '@/lib/i18nContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Send } from 'lucide-react';
import { format } from 'date-fns';

const CHANNELS = ['general','kitchen','bar','management'];

export default function OmniChat() {
  const { t } = useI18n();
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

  const sendMessage = async () => {
    if (!text.trim() || !user) return;
    await base44.entities.Message.create({
      sender_email: user.email,
      sender_name: user.full_name || user.email,
      content: text.trim(),
      channel,
      business_id: bid,
    });
    setText('');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-2rem)] p-6 md:p-8 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-space font-bold">{t('chat')}</h1>
        <Select value={channel} onValueChange={setChannel}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            {CHANNELS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="flex-1 overflow-y-auto bg-muted/30 rounded-xl p-4 space-y-3">
        {messages.map((m, i) => {
          const isMe = m.sender_email === user?.email;
          return (
            <div key={i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2 ${isMe ? 'bg-primary text-primary-foreground' : 'bg-card border border-border'}`}>
                {!isMe && <p className="text-xs font-semibold mb-0.5 opacity-70">{m.sender_name}</p>}
                <p className="text-sm">{m.content}</p>
                <p className={`text-[10px] mt-1 ${isMe ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
                  {m.created_date ? format(new Date(m.created_date), 'HH:mm') : ''}
                </p>
              </div>
            </div>
          );
        })}
        {messages.length === 0 && <p className="text-sm text-muted-foreground text-center py-12">Sin mensajes en #{channel}</p>}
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
        <Button onClick={sendMessage} disabled={!text.trim()}>
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}