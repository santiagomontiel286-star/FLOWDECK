import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { X, Search, UserCheck, User } from 'lucide-react';
import MemberPerformanceTab from '@/components/omni/MemberPerformanceTab';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function TeamMemberModal({ member, businessId, onClose, onSaved }) {
  const [activeTab, setActiveTab] = useState('datos');
  const [form, setForm] = useState(member || {
    user_email: '', full_name: '', phone: '',
    app_role: 'trabajador', primary_business_id: businessId,
    business_ids: [businessId], hourly_rate: '', notes: '',
  });
  const [saving, setSaving] = useState(false);
  // For new member: search among existing unassigned profiles
  const [searchEmail, setSearchEmail] = useState('');
  const [found, setFound] = useState(null); // existing UserProfile found by email
  const [searching, setSearching] = useState(false);

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSearch = async () => {
    if (!searchEmail) return;
    setSearching(true);
    const results = await base44.entities.UserProfile.filter({ user_email: searchEmail.trim().toLowerCase() });
    setSearching(false);
    if (results.length > 0) {
      const p = results[0];
      setFound(p);
      setForm({ ...p, business_ids: [...(p.business_ids || []), businessId], primary_business_id: businessId });
      toast.success(`Perfil encontrado: ${p.full_name || p.user_email}`);
    } else {
      setFound(null);
      setForm(prev => ({ ...prev, user_email: searchEmail.trim().toLowerCase() }));
      toast.info('No hay perfil existente. Se creará uno nuevo.');
    }
  };

  const handleSave = async () => {
    if (!form.user_email) return toast.error('El email es obligatorio');
    setSaving(true);
    const data = {
      ...form,
      hourly_rate: form.hourly_rate ? parseFloat(form.hourly_rate) : undefined,
      business_ids: [...new Set([...(form.business_ids || []), businessId])],
      primary_business_id: businessId,
    };
    if (member?.id || found?.id) {
      await base44.entities.UserProfile.update(member?.id || found.id, data);
    } else {
      await base44.entities.UserProfile.create(data);
    }
    toast.success(member ? 'Ficha actualizada' : 'Miembro añadido al equipo');
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-lg border border-border max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            <h2 className="font-space font-bold text-foreground">{member ? 'Ficha del empleado' : 'Añadir al equipo'}</h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>

        {/* Tabs — solo visible al editar */}
        {member && (
          <div className="flex gap-1 px-6 pt-3 shrink-0">
            {['datos', 'rendimiento'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${activeTab === tab ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}
              >
                {tab}
              </button>
            ))}
          </div>
        )}

        <div className="px-6 py-5 space-y-5 overflow-y-auto flex-1">
          {/* Pestaña Rendimiento */}
          {member && activeTab === 'rendimiento' && (
            <MemberPerformanceTab member={member} businessId={businessId} />
          )}

          {/* Pestaña Datos */}
          {activeTab === 'datos' && <>

          {/* Search existing user (only on new) */}
          {!member && (
            <div className="bg-muted/40 rounded-xl p-4 space-y-2">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Buscar por email</Label>
              <p className="text-xs text-muted-foreground">Si el empleado ya inició sesión en la app, puedes buscarlo aquí.</p>
              <div className="flex gap-2">
                <Input
                  type="email"
                  placeholder="empleado@email.com"
                  value={searchEmail}
                  onChange={e => setSearchEmail(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                />
                <Button variant="outline" onClick={handleSearch} disabled={searching} className="shrink-0">
                  <Search className="w-4 h-4" />
                </Button>
              </div>
              {found && (
                <div className="flex items-center gap-2 text-xs text-emerald-600 font-medium mt-1">
                  <UserCheck className="w-3.5 h-3.5" />
                  Perfil existente encontrado — se actualizará con los datos del equipo
                </div>
              )}
            </div>
          )}

          {/* Sección: Datos personales */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Datos personales</p>
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Email *</Label>
                <Input type="email" value={form.user_email ?? ''} onChange={e => set('user_email', e.target.value)} disabled={!!found} />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Nombre completo</Label>
                <Input value={form.full_name ?? ''} onChange={e => set('full_name', e.target.value)} />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Teléfono</Label>
                <Input type="tel" value={form.phone ?? ''} onChange={e => set('phone', e.target.value)} />
              </div>
            </div>
          </div>

          {/* Sección: Rol y condiciones */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Rol y condiciones laborales</p>
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Rol en la app</Label>
                <Select value={form.app_role} onValueChange={v => set('app_role', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="jefe">Jefe / Owner</SelectItem>
                    <SelectItem value="manager">Manager / Encargado</SelectItem>
                    <SelectItem value="trabajador">Trabajador</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Coste/hora (€)</Label>
                <Input type="number" min="0" step="0.5" value={form.hourly_rate ?? ''} onChange={e => set('hourly_rate', e.target.value)} placeholder="Ej: 12.50" />
              </div>
            </div>
          </div>

          {/* Sección: Notas internas */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Notas internas</p>
            <textarea
              className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring min-h-[72px] resize-none"
              placeholder="Observaciones del jefe (no visibles para el trabajador)..."
              value={form.notes ?? ''}
              onChange={e => set('notes', e.target.value)}
            />
          </div>

          {/* Fecha de alta (read-only si editar) */}
          {member?.created_date && (
            <div className="bg-muted/40 rounded-lg px-4 py-3 text-xs text-muted-foreground">
              <span className="font-medium">Alta en el sistema:</span>{' '}
              {format(new Date(member.created_date), "d 'de' MMMM 'de' yyyy", { locale: es })}
            </div>
          )}
          </>}
        </div>

        {activeTab === 'datos' && (
          <div className="px-6 py-4 border-t border-border flex gap-3 shrink-0">
            <Button variant="outline" onClick={onClose} className="flex-1">Cancelar</Button>
            <Button onClick={handleSave} disabled={saving} className="flex-1 gradient-omni text-white border-0">
              {saving ? 'Guardando...' : 'Guardar ficha'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}