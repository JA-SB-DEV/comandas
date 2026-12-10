import { BookOpen, ClipboardList, ShoppingBag } from 'lucide-react';
import { AppView } from '../types/pos';

interface MobileBottomNavProps {
  activeView: AppView;
  pendingOrdersCount: number;
  onSelectView: (view: AppView) => void;
}

export function MobileBottomNav({
  activeView,
  pendingOrdersCount,
  onSelectView,
}: MobileBottomNavProps) {
  const tabs: { id: AppView; label: string; icon: typeof ShoppingBag; count?: number }[] = [
    { id: 'pos', label: 'Tomar pedido', icon: ShoppingBag },
    {
      id: 'orders',
      label: 'Pedidos hoy',
      icon: ClipboardList,
      count: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
    },
    { id: 'menu', label: 'Menú', icon: BookOpen },
  ];

  return (
    <nav
      aria-label="Navegación móvil"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-neutral-200"
    >
      <div className="grid grid-cols-3 h-14">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectView(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer ${
                isActive ? 'text-[#EA580C]' : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {tab.count !== undefined && (
                  <span className="absolute -top-1.5 -right-3 font-mono tabular-nums text-[10px] font-bold text-[#EA580C]">
                    {tab.count}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
