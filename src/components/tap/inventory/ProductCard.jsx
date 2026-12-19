import { Package, Minus, Plus, Unlock } from 'lucide-react';
import StockStatusBadge, { getStockStatus } from './StockStatusBadge';

const borderColor = { danger: 'border-red-200 bg-red-50/30', warning: 'border-amber-200 bg-amber-50/20', ok: 'border-gray-100' };
const dotColor   = { danger: 'bg-red-400', warning: 'bg-amber-400', ok: 'bg-emerald-400' };

export default function ProductCard({ product: p, onEntry, onOpen, onCheckout }) {
  const status = getStockStatus(p);
  const total = (p.stock_sellado || 0) + (p.stock_en_uso || 0);

  return (
    <div className={`bg-white rounded-2xl border shadow-sm px-4 py-3 ${borderColor[status]}`}>
      <div className="flex items-center gap-3">
        {/* Status dot */}
        <div className="relative shrink-0">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${status === 'danger' ? 'bg-red-100' : status === 'warning' ? 'bg-amber-50' : 'bg-gray-50'}`}>
            <Package className={`w-5 h-5 ${status === 'danger' ? 'text-red-400' : status === 'warning' ? 'text-amber-400' : 'text-gray-400'}`} />
          </div>
          <span className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${dotColor[status]}`} />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-gray-800 truncate">{p.name}</p>
            <StockStatusBadge product={p} />
          </div>
          {p.sku && <p className="text-xs text-gray-400">SKU: {p.sku}</p>}

          {/* Dual stock bar */}
          <div className="flex items-center gap-3 mt-1.5">
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
              <span className="text-xs text-gray-500">Sellado: <b className="text-gray-700">{p.stock_sellado || 0}</b></span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-orange-400 shrink-0" />
              <span className="text-xs text-gray-500">En uso: <b className="text-gray-700">{p.stock_en_uso || 0}</b></span>
            </div>
            <span className="text-xs text-gray-400">/ mín {p.min_stock || 0}</span>
          </div>
        </div>

        {/* Total stock number */}
        <div className="text-right shrink-0">
          <p className={`text-xl font-space font-bold ${status === 'danger' ? 'text-red-500' : status === 'warning' ? 'text-amber-500' : 'text-gray-800'}`}>{total}</p>
          <p className="text-xs text-gray-400">{p.unit || 'uds'}</p>
        </div>
      </div>

      {/* Action row */}
      <div className="flex gap-2 mt-3">
        <button onClick={onEntry}
          className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold py-2 rounded-xl active:scale-95 transition-all">
          <Plus className="w-3.5 h-3.5" /> Entrada
        </button>
        <button onClick={onOpen}
          className="flex-1 flex items-center justify-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold py-2 rounded-xl active:scale-95 transition-all">
          <Unlock className="w-3.5 h-3.5" /> Apertura
        </button>
        <button onClick={onCheckout}
          className="flex-1 flex items-center justify-center gap-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-semibold py-2 rounded-xl active:scale-95 transition-all">
          <Minus className="w-3.5 h-3.5" /> Cierre
        </button>
      </div>
    </div>
  );
}