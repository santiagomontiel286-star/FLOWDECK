import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { callFunction } from '@/api/server';
import { CheckCircle2, Users, Package, Banknote, X, ChevronRight } from 'lucide-react';

const STEPS = [
  {
    id: 'team',
    icon: Users,
    title: 'Configura tu equipo',
    desc: 'Añade tus primeros empleados en la sección Equipo.',
    path: '/omni/team',
    color: 'text-blue-500',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
  },
  {
    id: 'inventory',
    icon: Package,
    title: 'Carga tu inventario',
    desc: 'Registra tus productos en Inventario.',
    path: '/omni/inventory',
    color: 'text-emerald-500',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
  },
  {
    id: 'cash',
    icon: Banknote,
    title: 'Abre tu primera caja',
    desc: 'Ve a Caja & POS y abre el turno del día.',
    path: '/omni/cash-control',
    color: 'text-amber-500',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
  },
];

export default function OnboardingBanner({ bid }) {
  const [completed, setCompleted] = useState({ team: false, inventory: false, cash: false });
  const [dismissed, setDismissed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bid) return;
    Promise.all([
      callFunction('teamMember', { action: 'list', business_id: bid }).then(r => r.members || []).catch(() => []),
      base44.entities.Product.filter({ business_id: bid }),
      base44.entities.CashControl.filter({ business_id: bid }),
    ]).then(([profiles, products, cashControls]) => {
      setCompleted({
        team: profiles.length > 1, // además de uno mismo
        inventory: products.length > 0,
        cash: cashControls.length > 0,
      });
      setLoading(false);
    });
  }, [bid]);

  const allDone = completed.team && completed.inventory && completed.cash;

  // No mostrar si está cargando, si se descartó o si todo está completado
  if (loading || dismissed || allDone) return null;

  const doneCount = Object.values(completed).filter(Boolean).length;

  return (
    <div className="bg-white border border-primary/20 rounded-2xl shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-primary/5 to-primary/10 px-5 py-4 flex items-start justify-between gap-4 border-b border-primary/10">
        <div>
          <p className="font-space font-bold text-foreground">¡Bienvenido a FlowDeck!</p>
          <p className="text-sm text-muted-foreground mt-0.5">
            Completa estos {3 - doneCount} pasos para poner en marcha tu negocio.
          </p>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-muted-foreground hover:text-foreground transition-colors shrink-0 mt-0.5"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
        {STEPS.map((step, i) => {
          const done = completed[step.id];
          const Icon = step.icon;
          return (
            <div key={step.id} className={`p-4 flex gap-3 ${done ? 'opacity-60' : ''}`}>
              <div className={`w-9 h-9 rounded-xl ${step.bg} flex items-center justify-center shrink-0`}>
                <Icon className={`w-4 h-4 ${step.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-xs font-semibold text-muted-foreground">Paso {i + 1}</span>
                  {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                </div>
                <p className="text-sm font-semibold text-foreground leading-tight">{step.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{step.desc}</p>
                {!done && (
                  <Link
                    to={step.path}
                    className={`inline-flex items-center gap-1 text-xs font-semibold mt-2 ${step.color} hover:underline`}
                  >
                    Empezar <ChevronRight className="w-3 h-3" />
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}