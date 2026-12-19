import { useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import KpiCard from '@/components/shared/KpiCard';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { TrendingUp, TrendingDown, AlertTriangle, DollarSign, ShoppingCart, Package } from 'lucide-react';

function MarginBadge({ pct }) {
  if (pct >= 40) return <Badge className="bg-green-100 text-green-700">Excelente</Badge>;
  if (pct >= 20) return <Badge className="bg-yellow-100 text-yellow-700">Aceptable</Badge>;
  if (pct >= 0) return <Badge className="bg-orange-100 text-orange-700">Bajo</Badge>;
  return <Badge className="bg-red-100 text-red-700">Negativo</Badge>;
}

export default function OmniProfitability() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;

  const { data: tickets = [] } = useQuery({
    queryKey: ['saletickets', bid],
    queryFn: () => base44.entities.SaleTicket.filter({ business_id: bid }, '-created_date', 500),
    enabled: !!bid,
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['purchaseorders', bid],
    queryFn: () => base44.entities.PurchaseOrder.filter({ business_id: bid }, '-created_date', 100),
    enabled: !!bid,
  });

  const { data: products = [] } = useQuery({
    queryKey: ['products', bid],
    queryFn: () => base44.entities.Product.filter({ business_id: bid }),
    enabled: !!bid,
  });

  // Aggregate metrics per product
  const productMetrics = {};
  tickets.forEach(ticket => {
    (ticket.items || []).forEach(item => {
      if (!productMetrics[item.product_id]) {
        productMetrics[item.product_id] = {
          product_name: item.product_name,
          total_revenue: 0,
          total_cogs: 0,
          total_qty: 0,
        };
      }
      // Use pre-calculated cogs from ticket item when available (protects against price changes)
      const itemRevenue = item.subtotal ?? (item.sell_price * item.qty);
      const itemCogs = item.cogs ?? (item.cost_price * item.qty);
      productMetrics[item.product_id].total_revenue += itemRevenue;
      productMetrics[item.product_id].total_cogs += itemCogs;
      productMetrics[item.product_id].total_qty += item.qty;
    });
  });

  const productRows = Object.values(productMetrics).map(m => ({
    ...m,
    gross_margin: m.total_revenue - m.total_cogs,
    margin_pct: m.total_revenue > 0 ? ((m.total_revenue - m.total_cogs) / m.total_revenue) * 100 : 0,
  })).sort((a, b) => b.gross_margin - a.gross_margin);

  // Aggregate by category using product catalog
  const catMap = {};
  products.forEach(p => { catMap[p.id] = p.category || 'Sin categoría'; });
  const categoryMetrics = {};
  tickets.forEach(ticket => {
    (ticket.items || []).forEach(item => {
      const cat = catMap[item.product_id] || 'Sin categoría';
      if (!categoryMetrics[cat]) categoryMetrics[cat] = { revenue: 0, cogs: 0 };
      const itemRevenue = item.subtotal ?? (item.sell_price * item.qty);
      const itemCogs = item.cogs ?? (item.cost_price * item.qty);
      categoryMetrics[cat].revenue += itemRevenue;
      categoryMetrics[cat].cogs += itemCogs;
    });
  });
  const categoryData = Object.entries(categoryMetrics).map(([name, m]) => ({
    name,
    margen: parseFloat((m.revenue - m.cogs).toFixed(2)),
    pct: m.revenue > 0 ? parseFloat(((m.revenue - m.cogs) / m.revenue * 100).toFixed(1)) : 0,
  })).sort((a, b) => b.margen - a.margen);

  const totalRevenue = tickets.reduce((s, t) => s + (t.total_revenue || 0), 0);
  const totalCogs = tickets.reduce((s, t) => s + (t.total_cogs || 0), 0);
  const totalMargin = totalRevenue - totalCogs;
  const marginPct = totalRevenue > 0 ? (totalMargin / totalRevenue) * 100 : 0;

  const pendingOrders = orders.filter(o => o.status === 'pendiente');
  const pendingOrdersCost = pendingOrders.reduce((s, o) => s + (o.total_cost || 0), 0);

  const lowProfitProducts = productRows.filter(p => p.margin_pct < 20);

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-space font-bold">Rentabilidad & P&L</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Trazabilidad completa desde compra hasta beneficio neto</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Ingresos totales" value={`${totalRevenue.toFixed(0)} €`} icon={TrendingUp} />
        <KpiCard title="COGS total" value={`${totalCogs.toFixed(0)} €`} icon={TrendingDown} />
        <KpiCard title="Margen bruto" value={`${totalMargin.toFixed(0)} €`} icon={DollarSign} />
        <KpiCard title="% Margen" value={`${marginPct.toFixed(1)}%`} icon={TrendingUp} />
      </div>

      {/* Compras pendientes */}
      {pendingOrders.length > 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <ShoppingCart className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-blue-800">
                  {pendingOrders.length} órdenes de compra pendientes · Coste previsto: {pendingOrdersCost.toFixed(2)} €
                </p>
                <p className="text-xs text-blue-600 mt-0.5">
                  {pendingOrders.filter(o => o.trigger === 'automatico').length} generadas automáticamente por stock bajo
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Productos no rentables */}
      {lowProfitProducts.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-4">
            <p className="text-sm font-semibold text-red-700 mb-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              {lowProfitProducts.length} producto(s) con margen bajo (&lt;20%)
            </p>
            <div className="flex flex-wrap gap-2">
              {lowProfitProducts.map(p => (
                <Badge key={p.product_name} className="bg-red-100 text-red-700 border border-red-200">
                  {p.product_name} · {p.margin_pct.toFixed(1)}%
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Margen por categoría */}
        <Card>
          <CardHeader><CardTitle className="text-base">Margen por categoría</CardTitle></CardHeader>
          <CardContent>
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={categoryData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v, n) => n === 'margen' ? [`${v} €`, 'Margen'] : [`${v}%`, '%']} />
                  <Bar dataKey="margen" radius={[4, 4, 0, 0]}>
                    {categoryData.map((entry, i) => (
                      <Cell key={i} fill={entry.margen >= 0 ? '#10b981' : '#ef4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground py-8 text-center">Sin ventas registradas aún</p>}
          </CardContent>
        </Card>

        {/* Órdenes de compra */}
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2">
            <Package className="w-4 h-4" /> Órdenes de reabastecimiento
          </CardTitle></CardHeader>
          <CardContent className="divide-y">
            {orders.slice(0, 8).map(o => (
              <div key={o.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-medium">{o.product_name}</p>
                  <p className="text-xs text-muted-foreground">{o.supplier} · {o.qty_ordered} uds</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{o.total_cost?.toFixed(2)} €</span>
                  <Badge className={
                    o.status === 'recibido' ? 'bg-green-100 text-green-700' :
                    o.status === 'enviado' ? 'bg-blue-100 text-blue-700' :
                    o.status === 'cancelado' ? 'bg-gray-100 text-gray-500' :
                    'bg-yellow-100 text-yellow-700'
                  }>{o.status}</Badge>
                </div>
              </div>
            ))}
            {orders.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">Sin órdenes generadas</p>}
          </CardContent>
        </Card>
      </div>

      {/* Product P&L table */}
      <Card>
        <CardHeader><CardTitle className="text-base">Rentabilidad por producto</CardTitle></CardHeader>
        <CardContent>
          {productRows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-muted-foreground uppercase border-b">
                    <th className="text-left py-2 pr-4">Producto</th>
                    <th className="text-right py-2 pr-4">Uds vendidas</th>
                    <th className="text-right py-2 pr-4">Ingresos</th>
                    <th className="text-right py-2 pr-4">COGS</th>
                    <th className="text-right py-2 pr-4">Margen</th>
                    <th className="text-right py-2">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {productRows.map(p => (
                    <tr key={p.product_name} className={p.margin_pct < 0 ? 'bg-red-50' : ''}>
                      <td className="py-2.5 pr-4 font-medium">{p.product_name}</td>
                      <td className="text-right py-2.5 pr-4 text-muted-foreground">{p.total_qty}</td>
                      <td className="text-right py-2.5 pr-4">{p.total_revenue.toFixed(2)} €</td>
                      <td className="text-right py-2.5 pr-4 text-red-500">−{p.total_cogs.toFixed(2)} €</td>
                      <td className={`text-right py-2.5 pr-4 font-semibold ${p.gross_margin >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                        {p.gross_margin.toFixed(2)} €
                      </td>
                      <td className="text-right py-2.5">
                        <MarginBadge pct={p.margin_pct} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              Sin datos de ventas aún. Usa el POS en Caja para registrar ventas.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}