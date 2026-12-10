import { Printer } from 'lucide-react';
import { AppView } from '../types/pos';

interface TopNavProps {
  activeView: AppView;
  printerConnected: boolean;
  onSelectView: (view: AppView) => void;
  onOpenPrinterSettings: () => void;
  onOpenCloseService: () => void;
}

export function TopNav({
  activeView,
  printerConnected,
  onSelectView,
  onOpenPrinterSettings,
  onOpenCloseService,
}: TopNavProps) {
  const navItems: { id: AppView; label: string }[] = [
    { id: 'pos', label: 'Tomar pedido' },
    { id: 'orders', label: 'Pedidos del día' },
    { id: 'menu', label: 'Menú' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-neutral-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('pos')}
          className="font-display text-lg font-bold tracking-tight text-neutral-900 whitespace-nowrap shrink-0 cursor-pointer text-left"
        >
          Comanda Fácil
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-8">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-neutral-900 after:absolute after:left-0 after:right-0 after:-bottom-[19px] after:h-0.5 after:bg-[#EA580C]'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Printer setup & primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPrinterSettings}
            title={
              printerConnected
                ? 'Impresora térmica conectada (ESC/POS)'
                : 'Configurar impresora térmica directa'
            }
            className={`min-h-[40px] px-3 py-2 rounded-lg border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2 ${
              printerConnected
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100/80'
                : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
            }`}
          >
            <span className="relative inline-flex items-center">
              <Printer className="w-4 h-4" />
              {printerConnected && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 absolute -top-0.5 -right-0.5 ring-2 ring-emerald-50" />
              )}
            </span>
            <span className="hidden sm:inline">
              {printerConnected ? 'Impresora lista' : 'Impresora'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCloseService}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-neutral-900 text-white text-xs sm:text-sm font-medium hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cerrar servicio
          </button>
        </div>
      </div>
    </header>
  );
}
