import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import KpiCard from '@/components/shared/KpiCard';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { TrendingUp, TrendingDown, AlertTriangle, DollarSign, ShoppingCart, Package, CheckCircle2, BarChart3 } from 'lucide-react';
import EmptyState from '@/components/shared/EmptyState';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

function MarginBadge({ pct }) {
  if (pct >= 40) return <Badge className="bg-green-100 text-green-700">Excelente</Badge>;
  if (pct >= 20) return <Badge className="bg-yellow-100 text-yellow-700">Aceptable</Badge>;
  if (pct >= 0) return <Badge className="bg-orange-100 text-orange-700">Bajo</Badge>;
  return <Badge className="bg-red-100 text-red-700">Negativo</Badge>;
}

// ─── TAB: Resumen Financiero (antes Rentabilidad) ───────────────────────────
function TabFinanciero({ bid }) {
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
    queryKey: ['products-prof', bid],
    queryFn: () => base44.entities.Product.filter({ business_id: bid }),
    enabled: !!bid,
  });

  const productMetrics = {};
  tickets.forEach(ticket => {
    (ticket.items || []).forEach(item => {
      if (!productMetrics[item.product_id]) {
        productMetrics[item.product_id] = { product_name: item.product_name, total_revenue: 0, total_cogs: 0, total_qty: 0 };
      }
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

  const catMap = {};
  products.forEach(p => { catMap[p.id] = p.category || 'Sin categoría'; });
  const categoryMetrics = {};
  tickets.forEach(ticket => {
    (ticket.items || []).forEach(item => {
      const cat = catMap[item.product_id] || 'Sin categoría';
      if (!categoryMetrics[cat]) categoryMetrics[cat] = { revenue: 0, cogs: 0 };
      categoryMetrics[cat].revenue += item.subtotal ?? (item.sell_price * item.qty);
      categoryMetrics[cat].cogs += item.cogs ?? (item.cost_price * item.qty);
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

  if (tickets.length === 0) {
    return (
      <EmptyState icon={DollarSign} title="Sin datos de ventas aún"
        description="Usa el POS en Caja para registrar ventas y ver aquí tu rentabilidad." />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Ingresos totales" value={`${totalRevenue.toFixed(0)} €`} icon={TrendingUp} />
        <KpiCard title="COGS total" value={`${totalCogs.toFixed(0)} €`} icon={TrendingDown} />
        <KpiCard title="Margen bruto" value={`${totalMargin.toFixed(0)} €`} icon={DollarSign} />
        <KpiCard title="% Margen" value={`${marginPct.toFixed(1)}%`} icon={TrendingUp} />
      </div>

      {pendingOrders.length > 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <ShoppingCart className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-blue-800">
                  {pendingOrders.length} órdenes pendientes · Coste previsto: {pendingOrdersCost.toFixed(2)} €
                </p>
                <p className="text-xs text-blue-600 mt-0.5">
                  {pendingOrders.filter(o => o.trigger === 'automatico').length} generadas automáticamente por stock bajo
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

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
                       <Cell key={i} fill={entry.margen >= 0 ? '#e8c547' : '#ef4444'} />
                     ))}
                   </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground py-8 text-center">Sin ventas registradas aún</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2">
            <Package className="w-4 h-4" /> Órdenes de reabastecimiento
          </CardTitle></CardHeader>
          <CardContent className="divide-y">
            {(() => {
              // Consolidar por producto: sumar qty y coste, tomar el status más reciente
              const consolidated = Object.values(
                orders.reduce((acc, o) => {
                  const key = o.product_id || o.product_name;
                  if (!acc[key]) {
                    acc[key] = { ...o, qty_ordered: 0, total_cost: 0 };
                  }
                  acc[key].qty_ordered += o.qty_ordered || 0;
                  acc[key].total_cost += o.total_cost || 0;
                  return acc;
                }, {})
              ).slice(0, 8);
              if (consolidated.length === 0) return <p className="text-sm text-muted-foreground py-6 text-center">Sin órdenes generadas</p>;
              return consolidated.map(o => (
                <div key={o.product_id || o.product_name} className="flex items-center justify-between py-2.5">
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
              ));
            })()}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Rentabilidad por producto</CardTitle></CardHeader>
        <CardContent>
          {productRows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-muted-foreground uppercase border-b">
                    <th className="text-left py-2 pr-4">Producto</th>
                    <th className="text-right py-2 pr-4">Uds</th>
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
                      <td className="text-right py-2.5"><MarginBadge pct={p.margin_pct} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">Sin datos de ventas aún.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ─── TAB: Operaciones (antes Analíticas) ────────────────────────────────────
function TabOperaciones({ bid }) {
  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', bid],
    queryFn: () => base44.entities.Transaction.filter({ business_id: bid }, '-created_date', 200),
    enabled: !!bid,
  });
  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', bid],
    queryFn: () => base44.entities.Task.filter({ business_id: bid }),
    enabled: !!bid,
  });
  const { data: products = [] } = useQuery({
    queryKey: ['products', bid],
    queryFn: () => base44.entities.Product.filter({ business_id: bid }),
    enabled: !!bid,
  });

  const revenueByCategory = Object.entries(
    transactions.filter(t => t.type === 'income').reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + (t.amount || 0);
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value: parseFloat(value.toFixed(2)) }));

  const expenseByCategory = Object.entries(
    transactions.filter(t => t.type === 'expense').reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + (t.amount || 0);
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value: parseFloat(value.toFixed(2)) }));

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + (t.amount || 0), 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + (t.amount || 0), 0);
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const lowStock = products.filter(p => (p.stock_sellado + p.stock_en_uso) <= (p.min_stock || 0)).length;

  const hasData = transactions.length > 0 || tasks.length > 0 || products.length > 0;

  if (!hasData) {
    return (
      <EmptyState icon={BarChart3} title="Sin datos suficientes"
        description="Las analíticas se generan automáticamente a medida que registras transacciones, tareas y movimientos de inventario." />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Ingresos totales" value={`${totalIncome.toFixed(0)} €`} icon={TrendingUp} />
        <KpiCard title="Gastos totales" value={`${totalExpense.toFixed(0)} €`} icon={TrendingDown} />
        <KpiCard title="Tareas completadas" value={completedTasks} icon={CheckCircle2} />
        <KpiCard title="Productos bajo mínimos" value={lowStock} icon={Package} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Ingresos por categoría</CardTitle></CardHeader>
          <CardContent>
            {revenueByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={revenueByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80}>
                    {revenueByCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => `${v} €`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground text-center py-8">Sin datos de ingresos</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Gastos por categoría</CardTitle></CardHeader>
          <CardContent>
            {expenseByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={expenseByCategory}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => `${v} €`} />
                  <Bar dataKey="value" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground text-center py-8">Sin datos de gastos</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ─── COMPONENTE PRINCIPAL ────────────────────────────────────────────────────
export default function OmniAnalytics() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const [tab, setTab] = useState('financiero');

  const tabs = [
    { id: 'financiero', label: 'Resumen financiero' },
    { id: 'operaciones', label: 'Operaciones' },
  ];

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-space font-bold text-foreground">Analíticas</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Rentabilidad, márgenes y operaciones en un solo lugar</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted/40 p-1 rounded-xl w-fit">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${tab === t.id ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'financiero' && <TabFinanciero bid={bid} />}
      {tab === 'operaciones' && <TabOperaciones bid={bid} />}
    </div>
  );
}