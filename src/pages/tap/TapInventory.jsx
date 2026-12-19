/**
 * TapInventory — Dashboard de Control de Stock por Estados
 * Bone & Steel design system
 */
import { useOutletContext } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Search, Camera, Sparkles, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';
import { getStockStatus } from '@/components/tap/inventory/StockStatusBadge';
import ProductCard from '@/components/tap/inventory/ProductCard';
import EntryDialog from '@/components/tap/inventory/EntryDialog';
import OpenDialog from '@/components/tap/inventory/OpenDialog';
import CloseShiftDialog from '@/components/tap/inventory/CloseShiftDialog';

const S = {
  bg: '#F7F7F5',
  surface: '#FFFFFF',
  border: 'rgba(0,0,0,0.08)',
  text: '#0A0A0A',
  textSub: '#6B6B6B',
  textMuted: '#A0A0A0',
  danger: '#DC2626',
  dangerBg: 'rgba(220,38,38,0.06)',
  warning: '#D97706',
  warningBg: 'rgba(217,119,6,0.06)',
  success: '#16A34A',
  successBg: 'rgba(22,163,74,0.06)',
};

export default function TapInventory() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [entryOpen, setEntryOpen]     = useState(false);
  const [entryPreset, setEntryPreset] = useState(null);
  const [openProd, setOpenProd]       = useState(null);
  const [closeProd, setCloseProd]     = useState(null);

  useEffect(() => {
    if (!bid) return;
    base44.entities.Product.filter({ business_id: bid, is_active: true })
      .then(data => setProducts(data))
      .catch(err => toast.error(err.message || 'No se pudo cargar el inventario'))
      .finally(() => setLoading(false));
  }, [bid]);

  const patchProduct = (updated) => {
    setProducts(prev => prev.map(p => p.id === updated.id ? { ...p, ...updated } : p));
  };

  const [ordering, setOrdering] = useState(false);
  const handleGenerarPedido = async () => {
    const lowProducts = products.filter(p => getStockStatus(p) === 'danger');
    if (lowProducts.length === 0 || ordering) return;
    setOrdering(true);
    try {
      // Evita duplicar pedidos que ya están pendientes.
      const pending = await base44.entities.PurchaseOrder.filter({ business_id: bid, status: 'pendiente' }).catch(() => []);
      const pendingIds = new Set(pending.map(o => o.product_id));
      let created = 0;
      for (const p of lowProducts) {
        if (pendingIds.has(p.id)) continue;
        const total = (p.stock_sellado || 0) + (p.stock_en_uso || 0);
        const qty = Math.max(1, Math.ceil((p.max_stock || (p.min_stock || 0) * 2) - total));
        await base44.entities.PurchaseOrder.create({
          business_id: bid, product_id: p.id, product_name: p.name,
          supplier: p.supplier || '',
          qty_ordered: qty,
          status: 'pendiente', trigger: 'manual',
          notes: 'Solicitud generada desde Flowdeck Go por stock mínimo',
        });
        created++;
      }
      if (created === 0) toast.info('Ya hay pedidos pendientes para estos productos');
      else toast.success(`${created} solicitud${created > 1 ? 'es' : ''} de pedido creada${created > 1 ? 's' : ''}`);
    } catch (err) {
      toast.error(err.message || 'No se pudo crear el pedido');
    } finally {
      setOrdering(false);
    }
  };

  const filtered = products.filter(p =>
    (p.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.sku || '').toLowerCase().includes(search.toLowerCase())
  );

  const danger  = filtered.filter(p => getStockStatus(p) === 'danger');
  const warning = filtered.filter(p => getStockStatus(p) === 'warning');
  const ok      = filtered.filter(p => getStockStatus(p) === 'ok');

  const totalSellado = products.reduce((s, p) => s + (p.stock_sellado || 0), 0);
  const totalEnUso   = products.reduce((s, p) => s + (p.stock_en_uso  || 0), 0);
  const totalAlerts  = products.filter(p => p.estado_alerta).length;

  return (
    <div style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 24, fontFamily: "'Inter', sans-serif" }}>

      {/* KPI Banner */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {[
          { label: 'Sellado', value: totalSellado, sub: 'en almacén', color: S.text, bg: S.surface },
          { label: 'En Uso', value: totalEnUso, sub: 'abiertos', color: S.textSub, bg: S.surface },
          {
            label: 'Alertas', value: totalAlerts, sub: 'productos',
            color: totalAlerts > 0 ? S.danger : S.success,
            bg: totalAlerts > 0 ? S.dangerBg : S.successBg,
            border: totalAlerts > 0 ? 'rgba(220,38,38,0.15)' : 'rgba(22,163,74,0.15)',
          },
        ].map(kpi => (
          <div key={kpi.label} style={{
            background: kpi.bg, border: `1px solid ${kpi.border || S.border}`,
            borderRadius: 12, padding: '12px 10px', textAlign: 'center',
          }}>
            <p style={{ fontSize: 9, fontWeight: 600, color: S.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{kpi.label}</p>
            <p style={{ fontSize: 24, fontWeight: 700, color: kpi.color, fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1 }}>{kpi.value}</p>
            <p style={{ fontSize: 9, color: S.textMuted, marginTop: 3 }}>{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Search + Scan */}
      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14, color: S.textMuted }} />
          <input
            style={{
              width: '100%', paddingLeft: 32, paddingRight: 12, height: 36,
              background: S.surface, border: `1px solid ${S.border}`,
              borderRadius: 8, fontSize: 13, color: S.text, outline: 'none',
              fontFamily: "'Inter', sans-serif",
            }}
            placeholder="Buscar producto o SKU..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button
          onClick={() => { setEntryPreset(null); setEntryOpen(true); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '0 14px', height: 36, borderRadius: 8,
            background: S.text, border: 'none', cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <Camera style={{ width: 14, height: 14, color: '#FFF' }} />
          <Sparkles style={{ width: 12, height: 12, color: 'rgba(255,255,255,0.60)' }} />
          <span style={{ fontSize: 12, fontWeight: 600, color: '#FFF' }}>Escanear</span>
        </button>
      </div>

      {loading && <p style={{ fontSize: 13, color: S.textMuted, textAlign: 'center', padding: '32px 0' }}>Cargando inventario...</p>}

      {/* DANGER */}
      {danger.length > 0 && (
        <section>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: S.danger }} />
              <p style={{ fontSize: 10, fontWeight: 700, color: S.danger, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Necesita Pedido ({danger.length})
              </p>
            </div>
            <button
              onClick={handleGenerarPedido}
              disabled={ordering}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                fontSize: 11, fontWeight: 600, color: '#FFF',
                background: S.danger, border: 'none',
                padding: '5px 10px', borderRadius: 6, cursor: 'pointer',
              }}
            >
              <ShoppingCart style={{ width: 12, height: 12 }} /> Generar pedido
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {danger.map(p => (
              <ProductCard key={p.id} product={p}
                onEntry={() => { setEntryPreset(p); setEntryOpen(true); }}
                onOpen={() => setOpenProd(p)}
                onCheckout={() => setCloseProd(p)}
              />
            ))}
          </div>
        </section>
      )}

      {/* WARNING */}
      {warning.length > 0 && (
        <section>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: S.warning }} />
            <p style={{ fontSize: 10, fontWeight: 700, color: S.warning, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Stock Bajo ({warning.length})
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {warning.map(p => (
              <ProductCard key={p.id} product={p}
                onEntry={() => { setEntryPreset(p); setEntryOpen(true); }}
                onOpen={() => setOpenProd(p)}
                onCheckout={() => setCloseProd(p)}
              />
            ))}
          </div>
        </section>
      )}

      {/* OK */}
      {ok.length > 0 && (
        <section>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: S.success }} />
            <p style={{ fontSize: 10, fontWeight: 700, color: S.success, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              En Stock ({ok.length})
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {ok.map(p => (
              <ProductCard key={p.id} product={p}
                onEntry={() => { setEntryPreset(p); setEntryOpen(true); }}
                onOpen={() => setOpenProd(p)}
                onCheckout={() => setCloseProd(p)}
              />
            ))}
          </div>
        </section>
      )}

      <EntryDialog
        open={entryOpen} preset={entryPreset} products={products} bid={bid}
        onClose={() => { setEntryOpen(false); setEntryPreset(null); }}
        onSaved={patchProduct}
      />
      <OpenDialog open={!!openProd} product={openProd} onClose={() => setOpenProd(null)} onSaved={patchProduct} />
      <CloseShiftDialog open={!!closeProd} product={closeProd} onClose={() => setCloseProd(null)} onSaved={patchProduct} />
    </div>
  );
}