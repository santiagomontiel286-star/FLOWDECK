import { useOutletContext } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Plus, Search, Phone, Mail, User, Truck, X, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import EmptyState from '@/components/shared/EmptyState';

function SupplierModal({ supplier, businessId, products, onClose, onSaved }) {
  const [form, setForm] = useState(supplier || {
    name: '', phone: '', email: '', contact_name: '', address: '', notes: '',
    product_ids: [], business_id: businessId,
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const toggleProduct = (pid) => {
    setForm(f => ({
      ...f,
      product_ids: f.product_ids?.includes(pid)
        ? f.product_ids.filter(id => id !== pid)
        : [...(f.product_ids || []), pid],
    }));
  };

  const handleSave = async () => {
    if (!form.name) return toast.error('El nombre es obligatorio');
    setSaving(true);
    try {
      const { id: _id, created_date: _c, updated_date: _u, created_by: _cb, created_by_id: _cbi, ...data } = form;
      if (supplier?.id) {
        await base44.entities.Supplier.update(supplier.id, { ...data, business_id: businessId });
      } else {
        await base44.entities.Supplier.create({ ...data, business_id: businessId });
      }
      toast.success(supplier ? 'Proveedor actualizado' : 'Proveedor creado');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.message || 'No se pudo guardar el proveedor');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-lg border border-border max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-primary" />
            <h2 className="font-space font-bold text-foreground">{supplier ? 'Editar proveedor' : 'Nuevo proveedor'}</h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>

        <div className="px-6 py-5 space-y-4 overflow-y-auto flex-1">
          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">Nombre del proveedor *</Label>
            <Input value={form.name} onChange={e => set('name', e.target.value)} placeholder="Ej: Distribuciones García" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground mb-1.5 block">Persona de contacto</Label>
              <Input value={form.contact_name ?? ''} onChange={e => set('contact_name', e.target.value)} placeholder="Nombre" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1.5 block">Teléfono</Label>
              <Input type="tel" value={form.phone ?? ''} onChange={e => set('phone', e.target.value)} placeholder="+34 600 000 000" />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">Email</Label>
            <Input type="email" value={form.email ?? ''} onChange={e => set('email', e.target.value)} placeholder="proveedor@email.com" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">Dirección</Label>
            <Input value={form.address ?? ''} onChange={e => set('address', e.target.value)} placeholder="Calle, ciudad..." />
          </div>

          {products.length > 0 && (
            <div>
              <Label className="text-xs text-muted-foreground mb-2 block">Productos que suministra</Label>
              <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                {products.map(p => (
                  <label key={p.id} className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer text-sm transition-colors ${form.product_ids?.includes(p.id) ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:bg-muted/40'}`}>
                    <input type="checkbox" className="hidden" checked={form.product_ids?.includes(p.id) || false} onChange={() => toggleProduct(p.id)} />
                    <Package className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{p.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">Notas</Label>
            <textarea
              className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring min-h-[64px] resize-none"
              placeholder="Condiciones de pago, horarios de entrega..."
              value={form.notes ?? ''}
              onChange={e => set('notes', e.target.value)}
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-border flex gap-3 shrink-0">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="flex-1 gradient-omni text-white border-0">
            {saving ? 'Guardando...' : 'Guardar proveedor'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function OmniSuppliers() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;

  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [editSupplier, setEditSupplier] = useState(null);
  const [showNew, setShowNew] = useState(false);

  const load = () => {
    if (!bid) return;
    Promise.all([
      base44.entities.Supplier.filter({ business_id: bid }),
      base44.entities.Product.filter({ business_id: bid }),
    ]).then(([s, p]) => {
      setSuppliers(s);
      setProducts(p);
    }).catch(err => toast.error(err.message || 'No se pudieron cargar los proveedores'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [bid]);

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este proveedor?')) return;
    try {
      await base44.entities.Supplier.delete(id);
      setSuppliers(prev => prev.filter(s => s.id !== id));
      toast.success('Proveedor eliminado');
    } catch (err) {
      toast.error(err.message || 'No se pudo eliminar el proveedor');
    }
  };

  const productMap = {};
  products.forEach(p => { productMap[p.id] = p.name; });

  const filtered = suppliers.filter(s =>
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.contact_name?.toLowerCase().includes(search.toLowerCase()) ||
    s.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-space font-bold text-foreground">Proveedores</h1>
          <p className="text-muted-foreground text-sm">{suppliers.length} proveedor{suppliers.length !== 1 ? 'es' : ''}</p>
        </div>
        <Button onClick={() => setShowNew(true)} className="gradient-omni text-white border-0 shadow-lg shadow-blue-500/20 hover:opacity-90">
          <Plus className="w-4 h-4 mr-2" /> Nuevo proveedor
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Buscar proveedor..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
      </div>

      {loading && <p className="text-muted-foreground text-sm">Cargando...</p>}

      {!loading && filtered.length === 0 && (
        <EmptyState
          icon={Truck}
          title="Sin proveedores aún"
          description="Añade tus proveedores para asociarlos a los productos del inventario y gestionar pedidos rápidamente."
          action="Añadir primer proveedor"
          onAction={() => setShowNew(true)}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(s => (
          <div key={s.id} className="stat-card space-y-3 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setEditSupplier(s)}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl gradient-omni flex items-center justify-center text-white font-bold shrink-0">
                  {s.name?.[0]?.toUpperCase() || 'P'}
                </div>
                <div>
                  <p className="font-space font-semibold text-foreground">{s.name}</p>
                  {s.contact_name && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <User className="w-3 h-3" /> {s.contact_name}
                    </p>
                  )}
                </div>
              </div>
              <button onClick={e => { e.stopPropagation(); handleDelete(s.id); }} className="p-1.5 rounded-lg hover:bg-red-50 transition-colors">
                <X className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
              </button>
            </div>

            <div className="space-y-1">
              {s.phone && (
                <p className="text-xs text-muted-foreground flex items-center gap-2">
                  <Phone className="w-3 h-3" /> {s.phone}
                </p>
              )}
              {s.email && (
                <p className="text-xs text-muted-foreground flex items-center gap-2">
                  <Mail className="w-3 h-3" /> {s.email}
                </p>
              )}
            </div>

            {s.product_ids?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {s.product_ids.slice(0, 3).map(pid => (
                  <span key={pid} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                    {productMap[pid] || pid}
                  </span>
                ))}
                {s.product_ids.length > 3 && (
                  <span className="text-xs text-muted-foreground px-1">+{s.product_ids.length - 3} más</span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {(showNew || editSupplier) && (
        <SupplierModal
          supplier={editSupplier}
          businessId={bid}
          products={products}
          onClose={() => { setShowNew(false); setEditSupplier(null); }}
          onSaved={load}
        />
      )}
    </div>
  );
}