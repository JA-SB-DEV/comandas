import { Pencil, Plus, Printer, Search, Sparkles, Store, Tag, Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CategoryPriceUpdate,
  MenuItem,
  MenuItemDraft,
  SCHEMA_LIMITS,
} from '../types/pos';
import { formatCOP } from '../utils/formatters';
import { CategoryPriceModal } from './CategoryPriceModal';
import { MenuItemModal } from './MenuItemModal';
import { PWAInstallButton } from './PWAInstallButton';

interface MenuManagerViewProps {
  storeName: string;
  menuItems: MenuItem[];
  categories: string[];
  loading: boolean;
  seedingMenu: boolean;
  printerConnected: boolean;
  onCreateItem: (draft: MenuItemDraft) => Promise<void>;
  onUpdateItem: (itemId: string, draft: MenuItemDraft) => Promise<void>;
  onBulkUpdateCategoryPrices: (
    category: string,
    updates: CategoryPriceUpdate[]
  ) => Promise<void>;
  onToggleAvailability: (item: MenuItem) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onSeedSampleMenu: () => Promise<void>;
  onSaveStoreName: (name: string) => Promise<void>;
  onOpenPrinterSettings: () => void;
}

export function MenuManagerView({
  storeName,
  menuItems,
  categories,
  loading,
  seedingMenu,
  printerConnected,
  onCreateItem,
  onUpdateItem,
  onBulkUpdateCategoryPrices,
  onToggleAvailability,
  onDeleteItem,
  onSeedSampleMenu,
  onSaveStoreName,
  onOpenPrinterSettings,
}: MenuManagerViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [savingItem, setSavingItem] = useState(false);
  const [categoryPriceModalOpen, setCategoryPriceModalOpen] = useState(false);
  const [savingCategoryPrices, setSavingCategoryPrices] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [storeNameInput, setStoreNameInput] = useState(storeName);
  const [savingStoreName, setSavingStoreName] = useState(false);

  useEffect(() => {
    setStoreNameInput(storeName);
  }, [storeName]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      const matchesCat = selectedCategory === 'Todas' || item.category === selectedCategory;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (item: MenuItem) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleSaveItem = async (draft: MenuItemDraft) => {
    setSavingItem(true);
    try {
      if (editingItem) {
        await onUpdateItem(editingItem.id, draft);
      } else {
        await onCreateItem(draft);
      }
      setModalOpen(false);
      setEditingItem(null);
    } finally {
      setSavingItem(false);
    }
  };

  const handleStoreNameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!storeNameInput.trim() || storeNameInput.trim() === storeName) return;
    setSavingStoreName(true);
    try {
      await onSaveStoreName(storeNameInput.trim());
    } finally {
      setSavingStoreName(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Menú permanente
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Guardado en Firebase · Tus productos y precios en COP permanecen intactos al cerrar
            servicio
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {menuItems.length === 0 ? (
            <button
              type="button"
              onClick={onSeedSampleMenu}
              disabled={seedingMenu}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm font-semibold hover:bg-neutral-50 transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>{seedingMenu ? 'Cargando...' : 'Cargar ejemplo'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCategoryPriceModalOpen(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm font-semibold hover:bg-neutral-50 transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Tag className="w-4 h-4" />
              <span>Precios por categoría</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenCreate}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#C2410C] transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo producto</span>
          </button>
        </div>
      </div>

      {/* Store Identity & Account Row */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <form onSubmit={handleStoreNameSubmit} className="flex-1 flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1 max-w-md">
            <label
              htmlFor="store-name-input"
              className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 mb-1.5"
            >
              <Store className="w-3.5 h-3.5 text-neutral-500" />
              Nombre de tu local (encabezado de comandas impresas)
            </label>
            <input
              id="store-name-input"
              type="text"
              maxLength={SCHEMA_LIMITS.STORE_NAME_MAX}
              value={storeNameInput}
              onChange={(e) => setStoreNameInput(e.target.value)}
              placeholder="Ej. Burger Valledupar"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
            />
          </div>
          <button
            type="submit"
            disabled={
              savingStoreName ||
              !storeNameInput.trim() ||
              storeNameInput.trim() === storeName
            }
            className="min-h-[44px] px-4 py-2 rounded-xl bg-neutral-900 text-white text-xs sm:text-sm font-semibold hover:bg-neutral-800 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
          >
            {savingStoreName ? 'Guardando...' : 'Guardar nombre'}
          </button>
        </form>

        <div className="pt-3 lg:pt-0 border-t lg:border-t-0 border-neutral-100 flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
          <button
            type="button"
            onClick={onOpenPrinterSettings}
            className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap ${
              printerConnected
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100/80'
                : 'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>{printerConnected ? 'Impresora térmica conectada' : 'Impresora USB / Serial'}</span>
          </button>
          <PWAInstallButton variant="button" />
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {['Todas', ...categories].map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-neutral-900 text-white'
                    : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar en el menú..."
            aria-label="Buscar en el menú"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
          />
        </div>
      </div>

      {/* Menu List Table */}
      {loading ? (
        <div className="bg-white border border-neutral-200 rounded-2xl divide-y divide-neutral-100">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="p-4 flex items-center justify-between animate-pulse">
              <div className="space-y-2">
                <div className="h-4 w-48 bg-neutral-200 rounded" />
                <div className="h-3 w-32 bg-neutral-100 rounded" />
              </div>
              <div className="h-4 w-20 bg-neutral-200 rounded" />
            </div>
          ))}
        </div>
      ) : menuItems.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-2xl p-10 text-center">
          <h2 className="text-lg font-bold text-neutral-900">Tu catálogo está vacío</h2>
          <p className="text-sm text-neutral-600 mt-2 max-w-md mx-auto mb-6">
            Agrega tus hamburguesas, perros, platos fuertes y bebidas con precio en pesos
            colombianos.
          </p>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#C2410C] cursor-pointer"
          >
            Crear primer producto
          </button>
        </div>
      ) : (
        <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/70 text-xs font-semibold text-neutral-500">
                  <th className="py-3.5 px-5">Producto</th>
                  <th className="py-3.5 px-4">Categoría</th>
                  <th className="py-3.5 px-4 text-right">Precio (COP)</th>
                  <th className="py-3.5 px-4">Estado</th>
                  <th className="py-3.5 px-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {filteredItems.map((item) => {
                  const isConfirmingDelete = confirmDeleteId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-neutral-50/70 transition-colors">
                      <td className="py-3.5 px-5 max-w-xs">
                        <p className="font-semibold text-neutral-900">{item.name}</p>
                        {item.description && (
                          <p className="text-xs text-neutral-500 truncate mt-0.5">
                            {item.description}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-neutral-600 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-neutral-900 whitespace-nowrap">
                        {formatCOP(item.price)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleAvailability(item)}
                          className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            item.available
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                          }`}
                        >
                          {item.available ? 'Disponible' : 'Agotado'}
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] px-2.5 rounded-lg border border-neutral-200 text-xs text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteItem(item.id);
                                setConfirmDeleteId(null);
                              }}
                              className="min-h-[36px] px-2.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                            >
                              Eliminar
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(item)}
                              aria-label={`Editar ${item.name}`}
                              className="min-h-[40px] min-w-[40px] rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 inline-flex items-center justify-center cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`Eliminar ${item.name}`}
                              className="min-h-[40px] min-w-[40px] rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 inline-flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <MenuItemModal
        open={modalOpen}
        editingItem={editingItem}
        existingCategories={categories}
        saving={savingItem}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
      />

      <CategoryPriceModal
        open={categoryPriceModalOpen}
        categories={categories}
        menuItems={menuItems}
        initialCategory={selectedCategory}
        saving={savingCategoryPrices}
        onClose={() => setCategoryPriceModalOpen(false)}
        onApply={async (category, updates) => {
          setSavingCategoryPrices(true);
          try {
            await onBulkUpdateCategoryPrices(category, updates);
            setCategoryPriceModalOpen(false);
          } finally {
            setSavingCategoryPrices(false);
          }
        }}
      />
    </div>
  );
}
