import { useOutletContext } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Building2, Plus, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import BusinessModal from '@/components/omni/BusinessModal';

export default function OmniNetwork() {
  const { profile } = useOutletContext();
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);

  const load = () => {
    base44.entities.Business.list().then(data => {
      setBusinesses(data);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-space font-bold text-foreground">Red de Negocios</h1>
          <p className="text-muted-foreground text-sm">{businesses.length} establecimientos</p>
        </div>
        <Button onClick={() => setShowNew(true)} className="gradient-omni text-white border-0">
          <Plus className="w-4 h-4 mr-2" /> Nuevo negocio
        </Button>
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
          <div key={b.id} className="stat-card group cursor-pointer">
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
          </div>
        ))}
      </div>

      {showNew && (
        <BusinessModal onClose={() => setShowNew(false)} onSaved={load} />
      )}
    </div>
  );
}