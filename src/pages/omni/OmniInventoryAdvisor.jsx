import { useOutletContext } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Bot, Send, Sparkles, Package, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import ReactMarkdown from 'react-markdown';

const QUICK_PROMPTS = [
  '¿Qué productos necesitan reposición urgente?',
  'Dame un análisis completo del inventario',
  '¿Cuáles son los productos con más salidas esta semana?',
  '¿Hay productos con exceso de stock?',
  'Genera las órdenes de compra pendientes',
];

export default function OmniInventoryAdvisor() {
  const { profile } = useOutletContext();
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    initConversation();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const initConversation = async () => {
    setInitializing(true);
    const conv = await base44.agents.createConversation({
      agent_name: 'inventory_advisor',
      metadata: { name: 'Sesión de inventario' },
    });
    setConversation(conv);
    setMessages(conv.messages || []);
    setInitializing(false);

    base44.agents.subscribeToConversation(conv.id, (data) => {
      setMessages([...data.messages]);
    });
  };

  const send = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading || !conversation) return;
    setInput('');
    setLoading(true);
    await base44.agents.addMessage(conversation, { role: 'user', content: msg });
    setLoading(false);
  };

  const reset = async () => {
    setMessages([]);
    setConversation(null);
    await initConversation();
  };

  return (
    <div className="flex flex-col h-[calc(100vh-0px)] bg-background">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl gradient-omni flex items-center justify-center">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-space font-bold text-foreground">Inventory Advisor</h1>
            <p className="text-xs text-muted-foreground">IA · Reposición y optimización de stock</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={reset} className="gap-1.5 text-muted-foreground">
          <RotateCcw className="w-3.5 h-3.5" /> Nueva sesión
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {initializing ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center gap-3 text-muted-foreground">
              <Sparkles className="w-8 h-8 animate-pulse text-primary" />
              <p className="text-sm">Iniciando advisor...</p>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-6 pb-10">
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl gradient-omni flex items-center justify-center mx-auto mb-4">
                <Package className="w-7 h-7 text-white" />
              </div>
              <h2 className="font-space font-bold text-foreground text-lg mb-1">Inventory Advisor</h2>
              <p className="text-muted-foreground text-sm max-w-xs">
                Analizo tus movimientos de stock y te digo exactamente qué y cuánto reponer.
              </p>
            </div>
            <div className="flex flex-col gap-2 w-full max-w-md">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  className="text-left px-4 py-3 rounded-xl border border-border bg-card hover:bg-muted/50 text-sm text-foreground transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m, i) => (
              <MessageBubble key={i} message={m} />
            ))}
            {loading && (
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center mt-0.5 shrink-0">
                  <Bot className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="bg-card border border-border rounded-2xl px-4 py-3">
                  <div className="flex gap-1">
                    {[0, 1, 2].map(i => (
                      <span key={i} className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Input */}
      <div className="px-4 pb-4 pt-2 border-t border-border shrink-0">
        {messages.length > 0 && (
          <div className="flex gap-2 mb-2 overflow-x-auto pb-1 scrollbar-none">
            {QUICK_PROMPTS.slice(0, 3).map(q => (
              <button
                key={q}
                onClick={() => send(q)}
                className="shrink-0 text-xs px-3 py-1.5 rounded-full border border-border bg-card hover:bg-muted/50 text-muted-foreground transition-colors whitespace-nowrap"
              >
                {q}
              </button>
            ))}
          </div>
        )}
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); send(); }}>
          <Input
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Pregunta sobre tu inventario..."
            className="flex-1 rounded-xl"
            disabled={loading || initializing}
          />
          <Button type="submit" size="icon" className="rounded-xl gradient-omni border-0" disabled={!input.trim() || loading || initializing}>
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}

function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  if (!message.content && !message.tool_calls?.length) return null;
  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center mt-0.5 shrink-0">
          <Bot className="w-4 h-4 text-muted-foreground" />
        </div>
      )}
      <div className={`max-w-[85%] ${isUser ? 'flex flex-col items-end' : ''}`}>
        {message.content && (
          <div className={`rounded-2xl px-4 py-2.5 ${isUser ? 'bg-primary text-primary-foreground' : 'bg-card border border-border'}`}>
            {isUser ? (
              <p className="text-sm">{message.content}</p>
            ) : (
              <ReactMarkdown
                className="text-sm prose prose-sm prose-slate max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
                components={{
                  p: ({ children }) => <p className="my-1 leading-relaxed">{children}</p>,
                  ul: ({ children }) => <ul className="my-1 ml-4 list-disc">{children}</ul>,
                  ol: ({ children }) => <ol className="my-1 ml-4 list-decimal">{children}</ol>,
                  li: ({ children }) => <li className="my-0.5">{children}</li>,
                  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                  h3: ({ children }) => <h3 className="text-sm font-semibold my-2">{children}</h3>,
                  code: ({ children }) => <code className="px-1 py-0.5 rounded bg-muted text-xs">{children}</code>,
                }}
              >
                {message.content}
              </ReactMarkdown>
            )}
          </div>
        )}
      </div>
    </div>
  );
}