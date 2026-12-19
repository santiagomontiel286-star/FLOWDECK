import { useOutletContext } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Building2, Plus, TrendingUp, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import CreateBusinessForm from '@/components/shared/CreateBusinessForm';
import { callFunction } from '@/api/server';
import { setCachedProfile } from '@/lib/useUserProfile';

export default function OmniNetwork() {
  const { profile } = useOutletContext();
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);

  const [switching, setSwitching] = useState(null);
  const isJefe = profile?.app_role === 'jefe';

  // Las reglas de acceso solo devuelven los negocios a los que pertenece el usuario.
  const load = () => {
    base44.entities.Business.list()
      .then(data => setBusinesses(data))
      .catch(err => toast.error(err.message || 'No se pudieron cargar los negocios'))
      .finally(() => setLoading(false));
  };

  const activate = async (b) => {
    setSwitching(b.id);
    try {
      const { profile: updated } = await callFunction('setActiveBusiness', { business_id: b.id });
      setCachedProfile(updated);
      toast.success(`Ahora gestionas "${b.name}"`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSwitching(null);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-space font-bold text-foreground">Red de Negocios</h1>
          <p className="text-muted-foreground text-sm">{businesses.length} establecimientos</p>
        </div>
        {isJefe && (
          <Button onClick={() => setShowNew(true)} className="gradient-omni text-white border-0">
            <Plus className="w-4 h-4 mr-2" /> Nuevo negocio
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading && <p className="text-muted-foreground text-sm">Cargando negocios...</p>}
        {!loading && businesses.length === 0 && (
          <div className="col-span-3 text-center py-16">
            <Building2 className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground">No hay negocios registrados.</p>
          </div>
        )}
        {businesses.map(b => (
          <div key={b.id} className={`stat-card group ${b.id === profile?.primary_business_id ? 'ring-2 ring-primary/40' : ''}`}>
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl gradient-omni flex items-center justify-center shrink-0 shadow-lg shadow-blue-500/20">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-space font-bold text-foreground">{b.name}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{b.industry || 'Sin sector'}</p>
              </div>
              <div className={`w-2 h-2 rounded-full mt-1 ${b.is_active ? 'bg-emerald-400' : 'bg-gray-300'}`} />
            </div>
            {b.address && (
              <p className="text-xs text-muted-foreground mb-3">{b.address}</p>
            )}
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <TrendingUp className="w-3 h-3" />
              <span>{b.currency || 'EUR'} · {b.timezone || 'Europe/Madrid'}</span>
            </div>
            <div className="mt-4">
              {b.id === profile?.primary_business_id ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Negocio activo
                </span>
              ) : (
                <Button size="sm" variant="outline" disabled={switching === b.id} onClick={() => activate(b)}>
                  {switching === b.id ? 'Cambiando...' : 'Gestionar este negocio'}
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Dialog open={showNew} onOpenChange={setShowNew}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Nuevo negocio</DialogTitle></DialogHeader>
          <CreateBusinessForm onCancel={() => setShowNew(false)} onCreated={() => { setShowNew(false); load(); }} />
        </DialogContent>
      </Dialog>
    </div>
  );
}