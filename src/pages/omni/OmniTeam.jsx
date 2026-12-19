import { useOutletContext } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { callFunction } from '@/api/server';
import { Users, Plus, Edit2, UserMinus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ROLE_LABELS } from '@/lib/roles';
import TeamMemberModal from '@/components/omni/TeamMemberModal';
import { toast } from 'sonner';

export default function OmniTeam() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editMember, setEditMember] = useState(null);
  const [showNew, setShowNew] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { members: list } = await callFunction('teamMember', { action: 'list', business_id: bid });
      setMembers(list || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const removeMember = async (m) => {
    if (!window.confirm(`¿Quitar a ${m.full_name || m.user_email} de este negocio?`)) return;
    try {
      await callFunction('teamMember', { action: 'remove', business_id: bid, email: m.user_email });
      toast.success('Miembro eliminado del equipo');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  useEffect(() => { if (bid) load(); }, [bid]);

  const roleBadge = {
    jefe: 'bg-purple-50 text-purple-700',
    manager: 'bg-blue-50 text-blue-700',
    trabajador: 'bg-emerald-50 text-emerald-700',
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-space font-bold text-foreground">Equipo</h1>
          <p className="text-muted-foreground text-sm">{members.length} personas</p>
        </div>
        <Button onClick={() => setShowNew(true)} className="gradient-omni text-white border-0">
          <Plus className="w-4 h-4 mr-2" /> Añadir miembro
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <p className="text-muted-foreground text-sm col-span-3">Cargando equipo...</p>}
        {!loading && members.length === 0 && (
          <div className="col-span-3 text-center py-12">
            <Users className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">No hay miembros registrados.</p>
          </div>
        )}
        {members.map(m => (
          <div key={m.id} className="stat-card flex items-start gap-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setEditMember(m)}>
            <div className="w-12 h-12 rounded-2xl gradient-omni flex items-center justify-center text-white text-lg font-bold shrink-0">
              {m.full_name?.[0] || m.user_email?.[0]?.toUpperCase() || '?'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-space font-semibold text-foreground">{m.full_name || m.user_email}</p>
              <p className="text-xs text-muted-foreground truncate">{m.user_email}</p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${roleBadge[m.app_role] || 'bg-gray-100 text-gray-500'}`}>
                  {ROLE_LABELS[m.app_role] || 'Sin rol'}
                </span>
                {m.hourly_rate > 0 && (
                  <span className="text-xs text-muted-foreground">{m.hourly_rate}€/h</span>
                )}
                {m.phone && (
                  <span className="text-xs text-muted-foreground">{m.phone}</span>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-1 shrink-0">
              <button onClick={e => { e.stopPropagation(); setEditMember(m); }} className="p-1.5 rounded-lg hover:bg-muted transition-colors" title="Editar">
                <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
              {m.user_email !== profile?.user_email && (
                <button onClick={e => { e.stopPropagation(); removeMember(m); }} className="p-1.5 rounded-lg hover:bg-red-50 transition-colors" title="Quitar del equipo">
                  <UserMinus className="w-3.5 h-3.5 text-red-400" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {(showNew || editMember) && (
        <TeamMemberModal
          member={editMember}
          businessId={bid}
          currentProfile={profile}
          onClose={() => { setShowNew(false); setEditMember(null); }}
          onSaved={load}
        />
      )}
    </div>
  );
}