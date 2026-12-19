import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Star, Plus, ThumbsUp, ThumbsDown, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const typeConfig = {
  positive: { icon: ThumbsUp, color: 'text-emerald-600', bg: 'bg-emerald-50', label: 'Positivo' },
  negative: { icon: ThumbsDown, color: 'text-red-500', bg: 'bg-red-50', label: 'Negativo' },
  neutral: { icon: Minus, color: 'text-gray-500', bg: 'bg-gray-100', label: 'Neutro' },
};

export default function MemberPerformanceTab({ member, businessId }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ note: '', rating: 3, type: 'neutral' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!member?.user_email) return;
    base44.entities.PerformanceNote.filter(
      { employee_email: member.user_email, business_id: businessId },
      '-created_date', 20
    ).then(data => setNotes(data))
      .catch(() => setNotes([]))
      .finally(() => setLoading(false));
  }, [member?.user_email, businessId]);

  const handleSave = async () => {
    if (!form.note.trim()) return toast.error('Escribe una nota');
    setSaving(true);
    try {
      const created = await base44.entities.PerformanceNote.create({
        ...form,
        employee_email: member.user_email,
        employee_name: member.full_name || member.user_email,
        business_id: businessId,
      });
      setNotes(prev => [created, ...prev]);
      setForm({ note: '', rating: 3, type: 'neutral' });
      setShowForm(false);
      toast.success('Nota añadida');
    } catch (err) {
      toast.error(err.message || 'No se pudo guardar la nota');
    } finally {
      setSaving(false);
    }
  };

  const avgRating = notes.length > 0
    ? (notes.reduce((s, n) => s + (n.rating || 0), 0) / notes.length).toFixed(1)
    : null;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {avgRating && (
            <>
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span className="text-sm font-semibold text-foreground">{avgRating} / 5</span>
              <span className="text-xs text-muted-foreground">({notes.length} notas)</span>
            </>
          )}
          {!avgRating && <span className="text-sm text-muted-foreground">Sin notas aún</span>}
        </div>
        <Button size="sm" variant="outline" onClick={() => setShowForm(v => !v)}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Nueva nota
        </Button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-muted/40 rounded-xl p-4 space-y-3">
          <textarea
            className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring min-h-[72px] resize-none"
            placeholder="Describe el comportamiento o situación..."
            value={form.note}
            onChange={e => setForm(p => ({ ...p, note: e.target.value }))}
          />
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} onClick={() => setForm(p => ({ ...p, rating: n }))}>
                  <Star className={`w-5 h-5 ${n <= form.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                </button>
              ))}
            </div>
            <select
              className="text-sm border border-input rounded-lg px-2 py-1.5 bg-card text-foreground"
              value={form.type}
              onChange={e => setForm(p => ({ ...p, type: e.target.value }))}
            >
              <option value="positive">Positivo</option>
              <option value="negative">Negativo</option>
              <option value="neutral">Neutro</option>
            </select>
          </div>
          <div className="flex gap-2 justify-end">
            <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar'}
            </Button>
          </div>
        </div>
      )}

      {/* Notes list */}
      {loading && <p className="text-sm text-muted-foreground text-center py-4">Cargando notas...</p>}
      <div className="space-y-2">
        {notes.map(n => {
          const cfg = typeConfig[n.type] || typeConfig.neutral;
          const Icon = cfg.icon;
          return (
            <div key={n.id} className="flex gap-3 p-3 rounded-xl border border-border bg-card">
              <div className={`w-7 h-7 rounded-full ${cfg.bg} flex items-center justify-center shrink-0 mt-0.5`}>
                <Icon className={`w-3.5 h-3.5 ${cfg.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map(s => (
                      <Star key={s} className={`w-3 h-3 ${s <= (n.rating || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`} />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {n.created_date ? format(new Date(n.created_date), "d MMM yyyy", { locale: es }) : ''}
                  </span>
                </div>
                <p className="text-sm text-foreground">{n.note}</p>
              </div>
            </div>
          );
        })}
        {!loading && notes.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">No hay notas de rendimiento para este empleado.</p>
        )}
      </div>
    </div>
  );
}