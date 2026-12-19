import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { callFunction } from '@/api/server';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Banknote, Plus, ShoppingCart, FileText } from 'lucide-react';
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

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ['cashcontrol', bid] });
    qc.invalidateQueries({ queryKey: ['tickets-today', bid] });
    qc.invalidateQueries({ queryKey: ['products', bid] });
  };

  const openShift = useMutation({
    mutationFn: (data) => callFunction('cashShift', {
      action: 'open', business_id: bid, opening_balance: data.opening_balance, notes: data.notes,
    }),
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      refreshAll();
      setOpenDialog(false);
      setForm({ opening_balance: '', notes: '' });
      toast.success('Caja abierta');
    },
  });

  const closeShift = useMutation({
    mutationFn: ({ id, closing, notes }) => callFunction('cashShift', {
      action: 'close', business_id: bid, id, closing_balance: closing, notes,
    }),
    onError: (err) => toast.error(err.message),
    onSuccess: ({ summary }) => {
      refreshAll();
      setClosingId(null);
      setCloseForm({ closing_balance: '', notes: '' });
      setShiftSummary(summary);
    },
  });

  const todayOpen = records.find(r => r.status === 'open');

  // Resumen del turno abierto: solo los tickets ligados a esta caja.
  const todayTickets = todayOpen ? tickets.filter(t => t.cash_control_id === todayOpen.id) : [];
  const todayRevenue = todayTickets.reduce((s, t) => s + (t.total_revenue || 0), 0);
  const todayCogs = todayTickets.reduce((s, t) => s + (t.total_cogs || 0), 0);
  const todayMargin = todayRevenue - todayCogs;
  const todayCash = todayTickets.filter(t => (t.payment_method || 'cash') === 'cash').reduce((s, t) => s + (t.total_revenue || 0), 0);
  const expectedCash = (todayOpen?.opening_balance || 0) + todayCash;
  const isValidAmount = (v) => v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0;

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
                  Caja abierta — {todayOpen.shift_date}
                </p>
                <p className="text-xs text-green-600 mt-0.5">
                  Fondo: {Number(todayOpen.opening_balance || 0).toFixed(2)} € · Tickets: {todayTickets.length} · Efectivo esperado: {expectedCash.toFixed(2)} €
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
                  <Badge variant={r.status === 'open' ? 'default' : 'secondary'}>{r.status === 'open' ? 'Abierta' : 'Cerrada'}</Badge>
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
                    <p className={Math.abs(r.discrepancy) < 0.01 ? 'text-green-600' : 'text-red-600'}>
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
            min="0"
            step="0.01"
            placeholder="Fondo de caja inicial (€)"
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
            <Button onClick={() => openShift.mutate(form)} disabled={!isValidAmount(form.opening_balance) || openShift.isPending}>
              {openShift.isPending ? 'Abriendo...' : 'Abrir turno'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Close shift dialog */}
      <Dialog open={!!closingId} onOpenChange={() => setClosingId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cerrar turno · Reporte ejecutivo</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Ventas del turno: <strong>{todayRevenue.toFixed(2)} €</strong> (en efectivo: <strong>{todayCash.toFixed(2)} €</strong>).
            Efectivo esperado en caja: <strong>{expectedCash.toFixed(2)} €</strong>.
            Introduce el recuento físico para calcular el descuadre.
          </p>
          <Input
            type="number"
            min="0"
            step="0.01"
            placeholder="Recuento físico de caja (€)"
            value={closeForm.closing_balance}
            onChange={e => setCloseForm(f => ({ ...f, closing_balance: e.target.value }))}
          />
          <Input
            placeholder="Notas del cierre (opcional)"
            value={closeForm.notes}
            onChange={e => setCloseForm(f => ({ ...f, notes: e.target.value }))}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setClosingId(null)}>Cancelar</Button>
            <Button
              onClick={() => closeShift.mutate({ id: closingId, closing: closeForm.closing_balance, notes: closeForm.notes })}
              disabled={!isValidAmount(closeForm.closing_balance) || closeShift.isPending}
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