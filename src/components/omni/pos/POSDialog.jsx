import { useState } from 'react';
import { callFunction } from '@/api/server';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, ShoppingCart, Package } from 'lucide-react';
import { toast } from 'sonner';

export default function POSDialog({ open, onClose, products, businessId, onSaleCreated }) {
  const [items, setItems] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [saving, setSaving] = useState(false);
  const [searchProd, setSearchProd] = useState('');

  const filteredProducts = products.filter(p => {
    const totalStock = (p.stock_sellado || 0) + (p.stock_en_uso || 0);
    const nameMatch = p.name?.toLowerCase().includes(searchProd.toLowerCase());
    return nameMatch && totalStock > 0 && p.is_active !== false;
  });

  const addItem = (product) => {
    setItems(prev => {
      const existing = prev.find(i => i.product_id === product.id);
      if (existing) {
        const available = (product.stock_sellado || 0) + (product.stock_en_uso || 0);
        if (existing.qty >= available) { toast.error(`Solo quedan ${available} uds de ${product.name}`); return prev; }
        return prev.map(i => i.product_id === product.id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, {
        product_id: product.id,
        product_name: product.name,
        qty: 1,
        sell_price: product.sell_price || 0,
        cost_price: product.cost_price || 0,
      }];
    });
    setSearchProd('');
  };

  const updateQty = (productId, qty) => {
    const prod = products.find(p => p.id === productId);
    const available = (prod?.stock_sellado || 0) + (prod?.stock_en_uso || 0);
    if (qty > available) { toast.error(`Solo quedan ${available} uds`); return; }
    if (qty <= 0) {
      setItems(prev => prev.filter(i => i.product_id !== productId));
    } else {
      setItems(prev => prev.map(i => i.product_id === productId ? { ...i, qty } : i));
    }
  };

  const totalRevenue = items.reduce((s, i) => s + i.sell_price * i.qty, 0);
  const totalCogs = items.reduce((s, i) => s + i.cost_price * i.qty, 0);
  const grossMargin = totalRevenue - totalCogs;

  const handleSell = async () => {
    if (items.length === 0) return toast.error('Añade al menos un producto');
    for (const item of items) {
      const prod = products.find(p => p.id === item.product_id);
      const totalStock = (prod?.stock_sellado || 0) + (prod?.stock_en_uso || 0);
      if (totalStock < item.qty) return toast.error(`Stock insuficiente: ${item.product_name}`);
    }
    setSaving(true);
    try {
      // El servidor recalcula precios, costes y stock: el navegador solo envía producto y cantidad.
      const { ticket, low_stock } = await callFunction('registerSale', {
        business_id: businessId,
        payment_method: paymentMethod,
        items: items.map(i => ({ product_id: i.product_id, qty: i.qty })),
      });
      toast.success(`Venta registrada: ${Number(ticket.total_revenue).toFixed(2)} € · Margen: ${Number(ticket.gross_margin).toFixed(2)} €`);
      if (low_stock?.length) toast.warning(`Stock bajo: ${low_stock.join(', ')}`);
      setItems([]);
      onSaleCreated?.();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary" />
            Punto de Venta (POS)
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Product search */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Añadir producto</p>
            <Input
              placeholder="Buscar producto..."
              value={searchProd}
              onChange={e => setSearchProd(e.target.value)}
            />
            {searchProd && (
              <div className="border border-border rounded-xl mt-1 divide-y max-h-48 overflow-y-auto bg-card shadow-lg">
                {filteredProducts.slice(0, 8).map(p => (
                  <button
                    key={p.id}
                    onClick={() => addItem(p)}
                    className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-muted text-left text-sm transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-muted-foreground" />
                      <span className="font-medium">{p.name}</span>
                      <span className="text-muted-foreground text-xs">
                        Stock: {(p.stock_sellado || 0) + (p.stock_en_uso || 0)} {p.unit}
                      </span>
                    </div>
                    <span className="font-semibold text-primary">{p.sell_price ? `${p.sell_price}€` : 'Sin precio'}</span>
                  </button>
                ))}
                {filteredProducts.length === 0 && (
                  <p className="text-xs text-muted-foreground px-4 py-3">Sin resultados con stock disponible</p>
                )}
              </div>
            )}
          </div>

          {/* Cart */}
          {items.length > 0 && (
            <div className="border border-border rounded-xl overflow-hidden">
              <div className="bg-muted/40 px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">
                Carrito
              </div>
              <div className="divide-y">
                {items.map(item => (
                  <div key={item.product_id} className="flex items-center gap-3 px-4 py-3">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.product_name}</p>
                      <p className="text-xs text-muted-foreground">
                        PVP: {item.sell_price}€ · Coste: {item.cost_price}€
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQty(item.product_id, item.qty - 1)}
                        className="w-6 h-6 rounded-md bg-muted flex items-center justify-center text-sm font-bold hover:bg-muted/80"
                      >−</button>
                      <span className="w-8 text-center text-sm font-semibold">{item.qty}</span>
                      <button
                        onClick={() => updateQty(item.product_id, item.qty + 1)}
                        className="w-6 h-6 rounded-md bg-muted flex items-center justify-center text-sm font-bold hover:bg-muted/80"
                      >+</button>
                    </div>
                    <span className="text-sm font-semibold w-16 text-right">
                      {(item.sell_price * item.qty).toFixed(2)}€
                    </span>
                    <button onClick={() => updateQty(item.product_id, 0)} className="text-destructive/60 hover:text-destructive">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="bg-muted/20 px-4 py-3 space-y-1 border-t">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Ingresos brutos</span>
                  <span className="font-semibold">{totalRevenue.toFixed(2)} €</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">COGS</span>
                  <span className="font-semibold text-red-500">−{totalCogs.toFixed(2)} €</span>
                </div>
                <div className="flex justify-between text-sm font-bold">
                  <span>Margen bruto</span>
                  <span className={grossMargin >= 0 ? 'text-green-600' : 'text-red-500'}>
                    {grossMargin.toFixed(2)} €
                    {totalRevenue > 0 && (
                      <span className="ml-1 text-xs font-normal">
                        ({((grossMargin / totalRevenue) * 100).toFixed(1)}%)
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Payment method */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Método de pago</p>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Efectivo</SelectItem>
                <SelectItem value="card">Tarjeta</SelectItem>
                <SelectItem value="transfer">Transferencia</SelectItem>
                <SelectItem value="other">Otro</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            onClick={handleSell}
            disabled={saving || items.length === 0}
            className="gradient-omni text-white border-0"
          >
            {saving ? 'Procesando...' : `Cobrar ${totalRevenue.toFixed(2)} €`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}