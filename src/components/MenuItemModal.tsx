import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { DEFAULT_CATEGORIES, MenuItem, MenuItemDraft, SCHEMA_LIMITS } from '../types/pos';
import { formatCOP, parseCOPInput } from '../utils/formatters';

interface MenuItemModalProps {
  open: boolean;
  editingItem: MenuItem | null;
  existingCategories: string[];
  saving: boolean;
  onClose: () => void;
  onSave: (draft: MenuItemDraft) => Promise<void>;
}

export function MenuItemModal({
  open,
  editingItem,
  existingCategories,
  saving,
  onClose,
  onSave,
}: MenuItemModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(DEFAULT_CATEGORIES[0]);
  const [priceInput, setPriceInput] = useState('');
  const [description, setDescription] = useState('');
  const [available, setAvailable] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setName(editingItem.name);
      setCategory(editingItem.category);
      setPriceInput(String(editingItem.price));
      setDescription(editingItem.description);
      setAvailable(editingItem.available);
    } else {
      setName('');
      setCategory(existingCategories[0] || DEFAULT_CATEGORIES[0]);
      setPriceInput('');
      setDescription('');
      setAvailable(true);
    }
    setValidationError(null);
  }, [open, editingItem, existingCategories]);

  if (!open) return null;

  const allCategorySuggestions = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...existingCategories])
  );
  const parsedPrice = parseCOPInput(priceInput);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setValidationError('Escribe el nombre del plato o bebida.');
      return;
    }
    if (!category.trim()) {
      setValidationError('Selecciona o escribe una categoría.');
      return;
    }
    setValidationError(null);
    await onSave({
      name: name.trim(),
      category: category.trim(),
      description: description.trim(),
      price: parsedPrice,
      available,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-modal-title"
        className="w-full max-w-lg bg-white border border-neutral-200 rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 id="menu-modal-title" className="text-lg font-bold text-neutral-900">
            {editingItem ? 'Editar producto del menú' : 'Nuevo producto del menú'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="item-name" className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Nombre del producto
            </label>
            <input
              id="item-name"
              type="text"
              required
              maxLength={SCHEMA_LIMITS.MENU_NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Hamburguesa Artesanal Clásica"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="item-category"
                className="block text-xs font-semibold text-neutral-700 mb-1.5"
              >
                Categoría
              </label>
              <input
                id="item-category"
                list="menu-category-options"
                type="text"
                required
                maxLength={SCHEMA_LIMITS.MENU_CATEGORY_MAX}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Ej. Hamburguesas"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
              />
              <datalist id="menu-category-options">
                {allCategorySuggestions.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="item-price"
                className="block text-xs font-semibold text-neutral-700 mb-1.5"
              >
                Precio en COP
              </label>
              <input
                id="item-price"
                type="text"
                inputMode="numeric"
                required
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value.replace(/[^\d.]/g, ''))}
                placeholder="18000"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-200 font-mono tabular-nums text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
              />
              <p className="text-xs text-neutral-500 mt-1 font-mono tabular-nums">
                Vista: {formatCOP(parsedPrice)}
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="item-description"
              className="block text-xs font-semibold text-neutral-700 mb-1.5"
            >
              Descripción breve (opcional)
            </label>
            <textarea
              id="item-description"
              rows={2}
              maxLength={SCHEMA_LIMITS.MENU_DESCRIPTION_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ingredientes o acompañamientos incluidos..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C] resize-none"
            />
          </div>

          <label className="flex items-center gap-3 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={available}
              onChange={(e) => setAvailable(e.target.checked)}
              className="w-5 h-5 rounded border-neutral-300 accent-[#EA580C]"
            />
            <span className="text-sm text-neutral-800">
              Disponible para tomar pedidos hoy
            </span>
          </label>

          {validationError && (
            <p role="alert" className="text-xs text-red-700 bg-red-50 rounded-lg px-3 py-2">
              {validationError}
            </p>
          )}

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#C2410C] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Guardando...' : editingItem ? 'Guardar cambios' : 'Agregar al menú'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
