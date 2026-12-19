import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Banknote, Plus, ShoppingCart, FileText, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import POSDialog from '@/components/omni/pos/POSDialog';
import ShiftSummaryDialog from '@/components/omni/pos/ShiftSummaryDialog';

export default function OmniCashControl() {
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const qc = useQueryClient();

  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ opening_balance: '', notes: '' });
  const [closeForm, setCloseForm] = useState({ closing_balance: '', notes: '' });
  const [closingId, setClosingId] = useState(null);
  const [showPOS, setShowPOS] = useState(false);
  const [shiftSummary, setShiftSummary] = useState(null);

  const today = new Date().toISOString().split('T')[0];

  const { data: records = [] } = useQuery({
    queryKey: ['cashcontrol', bid],
    queryFn: () => base44.entities.CashControl.filter({ business_id: bid }, '-shift_date', 20),
    enabled: !!bid,
  });

  const { data: products = [] } = useQuery({
    queryKey: ['products', bid],
    queryFn: () => base44.entities.Product.filter({ business_id: bid }),
    enabled: !!bid,
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ['tickets-today', bid],
    queryFn: () => base44.entities.SaleTicket.filter({ business_id: bid }, '-created_date', 200),
    enabled: !!bid,
  });

  const openShift = useMutation({
    mutationFn: async (data) => {
      // Guard: do not allow opening a second shift if one is already open
      const existing = await base44.entities.CashControl.filter({ business_id: bid, status: 'open' });
      if (existing.length > 0) throw new Error('Ya hay un turno abierto. Ciérralo primero.');
      return base44.entities.CashControl.create({
        ...data,
        business_id: bid,
        shift_date: today,
        status: 'open',
        opening_balance: parseFloat(data.opening_balance),
      });
    },
    onError: (err) => { toast.error(err.message); },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cashcontrol', bid] });
      setOpenDialog(false);
      setForm({ opening_balance: '', notes: '' });
    },
  });

  const closeShift = useMutation({
    mutationFn: async ({ id, closing }) => {
      const record = records.find(r => r.id === id);
      const todayTickets = tickets.filter(t => t.cash_control_id === id || t.created_date?.startsWith(today));
      const totalRevenue = todayTickets.reduce((s, t) => s + (t.total_revenue || 0), 0);
      const totalCogs = todayTickets.reduce((s, t) => s + (t.total_cogs || 0), 0);
      const grossMargin = totalRevenue - totalCogs;
      const expected = (record?.opening_balance || 0) + totalRevenue;
      const discrepancy = parseFloat(closing) - expected;

      await base44.entities.CashControl.update(id, {
        closing_balance: parseFloat(closing),
        expected_balance: expected,
        discrepancy,
        status: 'closed',
      });

      // Gather low stock alerts
      const lowStockProducts = products
        .filter(p => (p.stock_sellado || 0) + (p.stock_en_uso || 0) <= (p.min_stock || 0))
        .map(p => ({
          name: p.name,
          stock: (p.stock_sellado || 0) + (p.stock_en_uso || 0),
          min: p.min_stock,
        }));

      // Gather auto purchase orders created today
      const pos = await base44.entities.PurchaseOrder.filter({ business_id: bid, trigger: 'automatico' }, '-created_date', 20);
      const todayPos = pos.filter(o => o.created_date?.startsWith(today));

      return {
        shiftDate: today,
        openingBalance: record?.opening_balance || 0,
        closingBalance: parseFloat(closing),
        expectedBalance: expected,
        totalRevenue,
        totalCogs,
        grossMargin,
        grossMarginPct: totalRevenue > 0 ? (grossMargin / totalRevenue) * 100 : 0,
        discrepancy,
        ticketCount: todayTickets.length,
        lowStockAlerts: lowStockProducts,
        purchaseOrders: todayPos,
      };
    },
    onSuccess: (summary) => {
      qc.invalidateQueries({ queryKey: ['cashcontrol', bid] });
      setClosingId(null);
      setCloseForm({ closing_balance: '', notes: '' });
      setShiftSummary(summary);
    },
  });

  const todayOpen = records.find(r => r.status === 'open');

  // Today's ticket summary
  const todayTickets = tickets.filter(t =>
    t.cash_control_id === todayOpen?.id || t.created_date?.startsWith(today)
  );
  const todayRevenue = todayTickets.reduce((s, t) => s + (t.total_revenue || 0), 0);
  const todayCogs = todayTickets.reduce((s, t) => s + (t.total_cogs || 0), 0);
  const todayMargin = todayRevenue - todayCogs;

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-space font-bold">Control de Caja</h1>
        <div className="flex gap-2">
          {todayOpen && (
            <Button variant="outline" onClick={() => setShowPOS(true)}>
              <ShoppingCart className="w-4 h-4 mr-2" /> POS · Venta
            </Button>
          )}
          {!todayOpen && (
            <Button onClick={() => setOpenDialog(true)}>
              <Plus className="w-4 h-4 mr-2" /> Abrir turno
            </Button>
          )}
        </div>
      </div>

      {/* Active shift panel */}
      {todayOpen && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="text-sm font-semibold text-green-800">
                  Turno abierto — {format(new Date(), 'dd MMM yyyy')}
                </p>
                <p className="text-xs text-green-600 mt-0.5">
                  Apertura: {todayOpen.opening_balance?.toFixed(2)} € · Tickets: {todayTickets.length}
                </p>
              </div>
              <Button variant="outline" onClick={() => setClosingId(todayOpen.id)}>
                <FileText className="w-4 h-4 mr-2" /> Cerrar turno
              </Button>
            </div>

            {/* Live P&L for current shift */}
            {todayTickets.length > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="bg-white rounded-xl p-3 text-center border border-green-100">
                  <p className="text-xs text-muted-foreground">Ingresos</p>
                  <p className="text-lg font-bold text-green-700">{todayRevenue.toFixed(2)} €</p>
                </div>
                <div className="bg-white rounded-xl p-3 text-center border border-green-100">
                  <p className="text-xs text-muted-foreground">COGS</p>
                  <p className="text-lg font-bold text-red-500">−{todayCogs.toFixed(2)} €</p>
                </div>
                <div className="bg-white rounded-xl p-3 text-center border border-green-100">
                  <p className="text-xs text-muted-foreground">Margen bruto</p>
                  <p className={`text-lg font-bold ${todayMargin >= 0 ? 'text-green-700' : 'text-red-500'}`}>
                    {todayMargin.toFixed(2)} €
                    {todayRevenue > 0 && (
                      <span className="text-xs font-normal ml-1">
                        ({((todayMargin / todayRevenue) * 100).toFixed(1)}%)
                      </span>
                    )}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Historical records */}
      <div className="space-y-3">
        {records.map(r => (
          <Card key={r.id} className="p-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <div className="flex items-center gap-2">
                  <Banknote className="w-4 h-4 text-muted-foreground" />
                  <span className="font-medium text-sm">{r.shift_date}</span>
                  <Badge variant={r.status === 'open' ? 'default' : 'secondary'}>{r.status}</Badge>
                </div>
                <div className="mt-2 text-xs text-muted-foreground space-y-0.5">
                  <p>Apertura: <strong>{r.opening_balance?.toFixed(2)} €</strong></p>
                  {r.expected_balance != null && (
                    <p>Esperado: <strong>{r.expected_balance?.toFixed(2)} €</strong></p>
                  )}
                  {r.closing_balance != null && (
                    <p>Cierre: <strong>{r.closing_balance?.toFixed(2)} €</strong></p>
                  )}
                  {r.discrepancy != null && (
                    <p className={r.discrepancy === 0 ? 'text-green-600' : 'text-red-600'}>
                      Descuadre: {r.discrepancy > 0 ? '+' : ''}{r.discrepancy?.toFixed(2)} €
                    </p>
                  )}
                </div>
              </div>
            </div>
          </Card>
        ))}
        {records.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-12">Sin registros de caja</p>
        )}
      </div>

      {/* Open shift dialog */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Abrir turno de caja</DialogTitle></DialogHeader>
          <Input
            type="number"
            placeholder="Saldo de apertura (€)"
            value={form.opening_balance}
            onChange={e => setForm(f => ({ ...f, opening_balance: e.target.value }))}
          />
          <Input
            placeholder="Notas opcionales"
            value={form.notes}
            onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(false)}>Cancelar</Button>
            <Button onClick={() => openShift.mutate(form)} disabled={!form.opening_balance}>Abrir turno</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Close shift dialog */}
      <Dialog open={!!closingId} onOpenChange={() => setClosingId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cerrar turno · Reporte ejecutivo</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Ingresos POS del turno: <strong>{todayRevenue.toFixed(2)} €</strong>.
            Introduce el recuento físico de caja para calcular el descuadre.
          </p>
          <Input
            type="number"
            placeholder="Recuento físico de caja (€)"
            value={closeForm.closing_balance}
            onChange={e => setCloseForm(f => ({ ...f, closing_balance: e.target.value }))}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setClosingId(null)}>Cancelar</Button>
            <Button
              onClick={() => closeShift.mutate({ id: closingId, closing: closeForm.closing_balance })}
              disabled={!closeForm.closing_balance || closeShift.isPending}
              className="gradient-omni text-white border-0"
            >
              {closeShift.isPending ? 'Generando reporte...' : 'Cerrar y ver reporte'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* POS dialog */}
      {showPOS && (
        <POSDialog
          open={showPOS}
          onClose={() => setShowPOS(false)}
          products={products}
          cashControlId={todayOpen?.id}
          businessId={bid}
          onSaleCreated={() => {
            qc.invalidateQueries({ queryKey: ['tickets-today', bid] });
            qc.invalidateQueries({ queryKey: ['products', bid] });
          }}
        />
      )}

      {/* Shift summary / executive report */}
      {shiftSummary && (
        <ShiftSummaryDialog
          open={!!shiftSummary}
          onClose={() => setShiftSummary(null)}
          summary={shiftSummary}
        />
      )}
    </div>
  );
}