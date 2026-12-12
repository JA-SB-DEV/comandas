import { ArrowRight, ArrowUpDown, Percent, Tag, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CategoryPriceAdjustmentMode,
  CategoryPriceUpdate,
  MenuItem,
  SCHEMA_LIMITS,
} from '../types/pos';
import { formatCOP, parseCOPInput } from '../utils/formatters';

interface CategoryPriceModalProps {
  open: boolean;
  categories: string[];
  menuItems: MenuItem[];
  initialCategory?: string;
  saving: boolean;
  onClose: () => void;
  onApply: (category: string, updates: CategoryPriceUpdate[]) => Promise<void>;
}

function clampPrice(value: number): number {
  return Math.min(SCHEMA_LIMITS.PRICE_MAX, Math.max(0, Math.round(value)));
}

export function CategoryPriceModal({
  open,
  categories,
  menuItems,
  initialCategory,
  saving,
  onClose,
  onApply,
}: CategoryPriceModalProps) {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [mode, setMode] = useState<CategoryPriceAdjustmentMode>('fixed');
  const [fixedPrice, setFixedPrice] = useState(0);
  const [deltaDirection, setDeltaDirection] = useState<'up' | 'down'>('up');
  const [deltaAmount, setDeltaAmount] = useState(0);
  const [percentValue, setPercentValue] = useState('');
  const [roundToHundred, setRoundToHundred] = useState(true);

  useEffect(() => {
    if (!open) return;
    const validInitial =
      initialCategory && initialCategory !== 'Todas' && categories.includes(initialCategory)
        ? initialCategory
        : categories[0] ?? '';
    setSelectedCategory(validInitial);
    setMode('fixed');
    setFixedPrice(0);
    setDeltaDirection('up');
    setDeltaAmount(0);
    setPercentValue('');
    setRoundToHundred(true);
  }, [open, initialCategory, categories]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of menuItems) {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    }
    return map;
  }, [menuItems]);

  const categoryItems = useMemo(
    () =>
      menuItems
        .filter((item) => item.category === selectedCategory)
        .sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [menuItems, selectedCategory]
  );

  const previewRows = useMemo(() => {
    const sign = deltaDirection === 'up' ? 1 : -1;
    const parsedPercent = Number.parseFloat(percentValue.replace(',', '.'));
    const safePercent = Number.isFinite(parsedPercent) ? Math.max(0, Math.min(500, parsedPercent)) : 0;

    return categoryItems.map((item) => {
      let nextPrice = item.price;

      if (mode === 'fixed') {
        nextPrice = fixedPrice > 0 ? clampPrice(fixedPrice) : item.price;
      } else if (mode === 'delta') {
        nextPrice = deltaAmount > 0 ? clampPrice(item.price + sign * deltaAmount) : item.price;
      } else if (mode === 'percent') {
        if (safePercent > 0) {
          const raw = item.price * (1 + (sign * safePercent) / 100);
          nextPrice = clampPrice(roundToHundred ? Math.round(raw / 100) * 100 : raw);
        }
      }

      return {
        item,
        nextPrice,
        changed: nextPrice !== item.price,
      };
    });
  }, [categoryItems, mode, fixedPrice, deltaDirection, deltaAmount, percentValue, roundToHundred]);

  const changedUpdates: CategoryPriceUpdate[] = useMemo(
    () =>
      previewRows
        .filter((row) => row.changed)
        .map((row) => ({ itemId: row.item.id, newPrice: row.nextPrice })),
    [previewRows]
  );

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCategory || changedUpdates.length === 0) return;
    await onApply(selectedCategory, changedUpdates);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-price-modal-title"
        className="w-full max-w-xl bg-white border border-neutral-200 rounded-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 id="category-price-modal-title" className="text-base font-bold text-neutral-900">
              Cambiar precios por categoría
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Actualiza en un solo paso todos los productos de una categoría en COP
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar cambio de precios"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Category selector */}
            <div className="space-y-1.5">
              <label
                htmlFor="bulk-price-category"
                className="text-xs font-semibold text-neutral-700 block"
              >
                Categoría del menú
              </label>
              <select
                id="bulk-price-category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat} ({categoryCounts.get(cat) ?? 0}{' '}
                    {(categoryCounts.get(cat) ?? 0) === 1 ? 'producto' : 'productos'})
                  </option>
                ))}
              </select>
            </div>

            {/* Adjustment mode selector */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-neutral-700 block">
                Cómo deseas ajustar los precios
              </span>
              <div
                className="grid grid-cols-3 gap-1.5 p-1 bg-neutral-100 rounded-xl"
                role="group"
                aria-label="Modo de ajuste de precio"
              >
                {(
                  [
                    { id: 'fixed', label: 'Mismo precio', icon: Tag },
                    { id: 'delta', label: 'Sumar / Restar', icon: ArrowUpDown },
                    { id: 'percent', label: 'Porcentaje %', icon: Percent },
                  ] as const
                ).map(({ id, label, icon: Icon }) => {
                  const active = mode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMode(id)}
                      className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                        active
                          ? 'bg-white text-neutral-900 shadow-xs'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mode-specific inputs */}
            {mode === 'fixed' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="bulk-fixed-price"
                  className="text-xs font-semibold text-neutral-700 block"
                >
                  Nuevo precio único para toda la categoría (COP)
                </label>
                <input
                  id="bulk-fixed-price"
                  type="text"
                  inputMode="numeric"
                  value={fixedPrice > 0 ? String(fixedPrice) : ''}
                  onChange={(e) =>
                    setFixedPrice(Math.min(SCHEMA_LIMITS.PRICE_MAX, parseCOPInput(e.target.value)))
                  }
                  placeholder="Ej. 18000"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white font-mono tabular-nums text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
                />
                {fixedPrice > 0 && (
                  <p className="text-xs text-neutral-500 font-mono tabular-nums">
                    Todos quedarán en {formatCOP(fixedPrice)}
                  </p>
                )}
              </div>
            )}

            {mode === 'delta' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeltaDirection('up')}
                    className={`min-h-[40px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      deltaDirection === 'up'
                        ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    Subir precio (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeltaDirection('down')}
                    className={`min-h-[40px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      deltaDirection === 'down'
                        ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    Bajar precio (-)
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="bulk-delta-amount"
                    className="text-xs font-semibold text-neutral-700 block"
                  >
                    Valor a {deltaDirection === 'up' ? 'sumar' : 'restar'} (COP)
                  </label>
                  <input
                    id="bulk-delta-amount"
                    type="text"
                    inputMode="numeric"
                    value={deltaAmount > 0 ? String(deltaAmount) : ''}
                    onChange={(e) =>
                      setDeltaAmount(
                        Math.min(SCHEMA_LIMITS.PRICE_MAX, parseCOPInput(e.target.value))
                      )
                    }
                    placeholder="Ej. 1000"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white font-mono tabular-nums text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
                  />
                </div>
              </div>
            )}

            {mode === 'percent' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeltaDirection('up')}
                    className={`min-h-[40px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      deltaDirection === 'up'
                        ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    Aumentar (+%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeltaDirection('down')}
                    className={`min-h-[40px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      deltaDirection === 'down'
                        ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    Reducir (-%)
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="bulk-percent-value"
                    className="text-xs font-semibold text-neutral-700 block"
                  >
                    Porcentaje (%)
                  </label>
                  <input
                    id="bulk-percent-value"
                    type="number"
                    min="0"
                    max="500"
                    step="0.5"
                    value={percentValue}
                    onChange={(e) => setPercentValue(e.target.value)}
                    placeholder="Ej. 10"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white font-mono tabular-nums text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={roundToHundred}
                    onChange={(e) => setRoundToHundred(e.target.checked)}
                    className="h-4 w-4 accent-[#EA580C] rounded cursor-pointer"
                  />
                  <span>Redondear precios al $ 100 más cercano (ej. $ 19.800)</span>
                </label>
              </div>
            )}

            {/* Live Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-neutral-900">
                  Vista previa ({categoryItems.length}{' '}
                  {categoryItems.length === 1 ? 'producto' : 'productos'})
                </h3>
                {changedUpdates.length > 0 && (
                  <span className="text-[11px] font-semibold text-[#EA580C]">
                    {changedUpdates.length} con cambio
                  </span>
                )}
              </div>

              <div className="border border-neutral-200 rounded-xl divide-y divide-neutral-100 max-h-56 overflow-y-auto bg-neutral-50/50">
                {previewRows.length === 0 ? (
                  <p className="p-4 text-xs text-neutral-500 text-center">
                    No hay productos en esta categoría.
                  </p>
                ) : (
                  previewRows.map(({ item, nextPrice, changed }) => (
                    <div
                      key={item.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs bg-white"
                    >
                      <span className="font-medium text-neutral-900 truncate">{item.name}</span>
                      <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                        <span className={changed ? 'text-neutral-400 line-through' : 'text-neutral-700'}>
                          {formatCOP(item.price)}
                        </span>
                        {changed && (
                          <>
                            <ArrowRight className="w-3.5 h-3.5 text-neutral-400" />
                            <span className="font-bold text-[#EA580C]">
                              {formatCOP(nextPrice)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-neutral-200 bg-neutral-50/70 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || changedUpdates.length === 0}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#C2410C] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
            >
              {saving
                ? 'Actualizando...'
                : changedUpdates.length > 0
                  ? `Aplicar a ${changedUpdates.length} ${changedUpdates.length === 1 ? 'producto' : 'productos'}`
                  : 'Ingresa un ajuste'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
