import { AlertTriangle, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function StockAlertBanner({ alerts }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed || alerts.length === 0) return null;

  return (
    <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="text-sm font-semibold text-red-700">
          {alerts.length} producto{alerts.length > 1 ? 's' : ''} bajo el stock mínimo
        </p>
        <div className="flex flex-wrap gap-2 mt-1">
          {alerts.map((a, i) => (
            <span key={i} className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">
              {a.product_name} ({a.current_stock}/{a.min_stock})
            </span>
          ))}
        </div>
        <Link to="/omni/inventory" className="text-xs text-red-600 font-medium mt-1 inline-block underline">
          Ver inventario →
        </Link>
      </div>
      <button onClick={() => setDismissed(true)} className="text-red-400 hover:text-red-600 transition-colors">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}