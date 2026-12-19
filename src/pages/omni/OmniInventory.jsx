import { useOutletContext } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Plus, Search, AlertTriangle, Package, ArrowUpDown, Edit2, Trash2 } from 'lucide-react';
import EmptyState from '@/components/shared/EmptyState';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import ProductModal from '@/components/omni/ProductModal';
import StockAdjustModal from '@/components/omni/StockAdjustModal';
import { toast } from 'sonner';

export default function OmniInventory() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [editProduct, setEditProduct] = useState(null);
  const [adjustProduct, setAdjustProduct] = useState(null);
  const [showNew, setShowNew] = useState(false);

  const load = () => {
    if (!bid) return;
    base44.entities.Product.filter({ business_id: bid })
      .then(data => setProducts(data))
      .catch(err => toast.error(err.message || 'No se pudo cargar el inventario'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [bid]);

  // Real-time updates from Tap Work scanners
  useEffect(() => {
    const unsub = base44.entities.Product.subscribe((event) => {
      if (event.type === 'delete') {
        setProducts(prev => prev.filter(p => p.id !== event.id));
        return;
      }
      if (event.data?.business_id !== bid) return;
      if (event.type === 'update') {
        setProducts(prev => prev.map(p => p.id === event.id ? event.data : p));
      } else if (event.type === 'create') {
        setProducts(prev => prev.some(p => p.id === event.id) ? prev : [...prev, event.data]);
      }
    });
    return unsub;
  }, [bid]);

  const filtered = products.filter(p =>
    p.name?.toLowerCase().includes(search.toLowerCase()) ||
    p.sku?.toLowerCase().includes(search.toLowerCase()) ||
    p.category?.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este producto? Esta acción no se puede deshacer.')) return;
    try {
      await base44.entities.Product.delete(id);
      setProducts(prev => prev.filter(p => p.id !== id));
      toast.success('Producto eliminado');
    } catch (err) {
      toast.error(err.message || 'No se pudo eliminar el producto');
    }
  };

  const totalStock = (p) => (p.stock_sellado || 0) + (p.stock_en_uso || 0);
  const lowStock = products.filter(p => totalStock(p) < (p.min_stock || 0)).length;

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-space font-bold text-foreground">Inventario</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{products.length} productos · {lowStock} bajo mínimos</p>
        </div>
        <Button onClick={() => setShowNew(true)} className="gradient-omni text-white border-0 shadow-lg shadow-blue-500/20 hover:opacity-90">
          <Plus className="w-4 h-4 mr-2" /> Nuevo producto
        </Button>
      </div>

      {lowStock > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-500" />
          <p className="text-sm text-red-700 font-medium">{lowStock} producto{lowStock > 1 ? 's' : ''} bajo stock mínimo</p>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por nombre, SKU o categoría..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_80px] text-xs font-semibold text-muted-foreground uppercase tracking-wide px-4 py-3 border-b border-border bg-muted/30">
          <span>Producto</span>
          <span>SKU</span>
          <span>Stock</span>
          <span>Mínimo</span>
          <span>Precio coste</span>
          <span></span>
        </div>

        {loading && (
          <div className="px-4 py-8 text-center text-muted-foreground text-sm">Cargando inventario...</div>
        )}

        {!loading && filtered.length === 0 && (
          <EmptyState
            icon={Package}
            title={search ? 'Sin resultados' : 'Sin productos en inventario'}
            description={search ? `No hay productos que coincidan con "${search}".` : 'Registra tus productos para controlar el stock en tiempo real desde el almacén o cocina.'}
            action={search ? undefined : 'Añadir producto'}
            onAction={() => setShowNew(true)}
          />
        )}

        <div className="divide-y divide-border">
          {filtered.map(p => {
            const total = totalStock(p);
            const isLow = total <= (p.min_stock || 0);
            return (
              <div key={p.id} className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_80px] items-center px-4 py-3 hover:bg-muted/20 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Package className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.category || '—'}</p>
                  </div>
                </div>
                <span className="text-sm text-muted-foreground">{p.sku || '—'}</span>
                <span className={`text-sm font-semibold ${isLow ? 'text-red-500' : 'text-foreground'}`}>
                  {total} {p.unit || 'uds'}
                  {isLow && <AlertTriangle className="w-3 h-3 inline ml-1" />}
                </span>
                <span className="text-sm text-muted-foreground">{p.min_stock}</span>
                <span className="text-sm text-muted-foreground">{p.cost_price ? `${p.cost_price}€` : '—'}</span>
                <div className="flex items-center gap-1 justify-end">
                  <button onClick={() => setAdjustProduct(p)} className="p-1.5 rounded-lg hover:bg-muted transition-colors" title="Ajustar stock">
                    <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                  <button onClick={() => setEditProduct(p)} className="p-1.5 rounded-lg hover:bg-muted transition-colors" title="Editar">
                    <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                  <button onClick={() => handleDelete(p.id)} className="p-1.5 rounded-lg hover:bg-red-50 transition-colors" title="Eliminar">
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {(showNew || editProduct) && (
        <ProductModal
          product={editProduct}
          businessId={bid}
          onClose={() => { setShowNew(false); setEditProduct(null); }}
          onSaved={load}
        />
      )}
      {adjustProduct && (
        <StockAdjustModal
          product={adjustProduct}
          profile={profile}
          onClose={() => setAdjustProduct(null)}
          onSaved={load}
        />
      )}
    </div>
  );
}