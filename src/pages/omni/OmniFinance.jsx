import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useI18n } from '@/lib/i18nContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import EmptyState from '@/components/shared/EmptyState';
import { format } from 'date-fns';
import KpiCard from '@/components/shared/KpiCard';

const CATEGORIES = ['sales','tips','supplies','labor','rent','utilities','maintenance','other'];
const METHODS = ['cash','card','transfer','other'];

export default function OmniFinance() {
  const { t } = useI18n();
  const { profile } = useOutletContext();
  const bid = profile?.primary_business_id;
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ type: 'income', amount: '', description: '', category: 'sales', payment_method: 'cash' });

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', bid],
    queryFn: () => base44.entities.Transaction.filter({ business_id: bid }, '-created_date', 100),
    enabled: !!bid,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Transaction.create({ ...data, business_id: bid, amount: parseFloat(data.amount) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['transactions', bid] }); setOpen(false); setForm({ type: 'income', amount: '', description: '', category: 'sales', payment_method: 'cash' }); },
  });

  const today = new Date().toISOString().split('T')[0];
  const todayTx = transactions.filter(tx => tx.created_date?.startsWith(today));
  const totalIncome = todayTx.filter(tx => tx.type === 'income').reduce((s, tx) => s + (tx.amount || 0), 0);
  const totalExpense = todayTx.filter(tx => tx.type === 'expense').reduce((s, tx) => s + (tx.amount || 0), 0);
  const netProfit = totalIncome - totalExpense;

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-space font-bold">{t('finance')}</h1>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" />{t('addTransaction')}</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title={t('income')} value={`${totalIncome.toFixed(2)} €`} icon={TrendingUp} />
        <KpiCard title={t('expense')} value={`${totalExpense.toFixed(2)} €`} icon={TrendingDown} />
        <KpiCard title={t('netProfit')} value={`${netProfit.toFixed(2)} €`} icon={DollarSign} />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">{t('recentActivity')}</CardTitle></CardHeader>
        <CardContent className="divide-y">
          {transactions.slice(0, 30).map(tx => (
            <div key={tx.id} className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${tx.type === 'income' ? 'bg-green-500' : 'bg-red-500'}`} />
                <div>
                  <p className="text-sm font-medium">{tx.description || tx.category}</p>
                  <p className="text-xs text-muted-foreground">
                    {tx.created_date ? format(new Date(tx.created_date), 'dd MMM, HH:mm') : ''}
                    {' · '}{tx.payment_method}
                  </p>
                </div>
              </div>
              <span className={`text-sm font-semibold ${tx.type === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                {tx.type === 'income' ? '+' : '-'}{tx.amount?.toFixed(2)} €
              </span>
            </div>
          ))}
          {transactions.length === 0 && (
            <EmptyState
              icon={DollarSign}
              title="Sin transacciones registradas"
              description="Registra ingresos y gastos del día para llevar un control financiero preciso de tu negocio."
              action="Añadir transacción"
              onAction={() => setOpen(true)}
            />
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('addTransaction')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="income">{t('income')}</SelectItem>
                <SelectItem value="expense">{t('expense')}</SelectItem>
              </SelectContent>
            </Select>
            <Input type="number" placeholder={t('amount')} value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
            <Input placeholder={t('description')} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={form.payment_method} onValueChange={v => setForm(f => ({ ...f, payment_method: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
            <Button
              onClick={() => createMutation.mutate(form)}
              disabled={!form.amount || parseFloat(form.amount) <= 0 || createMutation.isPending}
            >
              {createMutation.isPending ? 'Guardando...' : t('save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}