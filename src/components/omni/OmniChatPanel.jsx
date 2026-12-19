import { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { MessageSquare, X, Send, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';

const CHANNELS = ['general', 'kitchen', 'bar', 'management'];

export default function OmniChatPanel({ profile }) {
  const [open, setOpen] = useState(false);
  const [channel, setChannel] = useState('general');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [user, setUser] = useState(null);
  const [unread, setUnread] = useState(0);
  const bottomRef = useRef(null);
  const bid = profile?.primary_business_id;

  useEffect(() => { base44.auth.me().then(setUser); }, []);

  useEffect(() => {
    if (!bid) return;
    base44.entities.Message.filter({ business_id: bid, channel }, 'created_date', 50).then(setMessages);
    const unsub = base44.entities.Message.subscribe((event) => {
      if (event.data?.business_id !== bid || event.data?.channel !== channel) return;
      if (event.type === 'create') {
        setMessages(prev => [...prev, event.data]);
        if (!open) setUnread(u => u + 1);
      }
    });
    return unsub;
  }, [bid, channel, open]);

  useEffect(() => {
    if (open) { setUnread(0); bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }
  }, [open, messages]);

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
    <>
      {/* Panel deslizable */}
      {open && (
        <div className="fixed bottom-20 right-6 z-50 w-80 md:w-96 bg-card border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden" style={{ maxHeight: '70vh' }}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30 shrink-0">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-primary" />
              <span className="font-space font-semibold text-sm text-foreground">Chat del equipo</span>
            </div>
            <div className="flex items-center gap-2">
              <Select value={channel} onValueChange={setChannel}>
                <SelectTrigger className="h-7 text-xs w-32 border-0 bg-transparent focus:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHANNELS.map(c => <SelectItem key={c} value={c} className="text-xs">#{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
            {messages.map((m, i) => {
              const isMe = m.sender_email === user?.email;
              return (
                <div key={i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-3 py-2 ${isMe ? 'bg-primary text-primary-foreground' : 'bg-muted border border-border'}`}>
                    {!isMe && <p className="text-xs font-semibold mb-0.5 opacity-70">{m.sender_name}</p>}
                    <p className="text-sm">{m.content}</p>
                    <p className={`text-[10px] mt-0.5 ${isMe ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
                      {m.created_date ? format(new Date(m.created_date), 'HH:mm') : ''}
                    </p>
                  </div>
                </div>
              );
            })}
            {messages.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-8">Sin mensajes en #{channel}</p>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="px-3 py-3 border-t border-border shrink-0 flex gap-2">
            <Input
              placeholder="Escribe un mensaje..."
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              className="h-9 text-sm"
            />
            <Button size="icon" onClick={sendMessage} disabled={!text.trim()} className="h-9 w-9 shrink-0">
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Botón flotante */}
      <button
        onClick={() => setOpen(o => !o)}
        className="fixed bottom-6 right-6 z-50 w-13 h-13 rounded-full gradient-omni shadow-lg shadow-blue-500/30 flex items-center justify-center hover:opacity-90 transition-all hover:scale-105 active:scale-95"
        style={{ width: 52, height: 52 }}
        title="Chat del equipo"
      >
        <MessageSquare className="w-5 h-5 text-white" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
    </>
  );
}