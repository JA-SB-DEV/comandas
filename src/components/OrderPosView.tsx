import { Plus, Search, ShoppingBag, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BasePaymentMethod,
  MenuItem,
  OrderLineItem,
  OrderType,
  PaymentMethod,
  PaymentSplit,
} from '../types/pos';
import { formatCOP } from '../utils/formatters';
import { OrderTicketPanel } from './OrderTicketPanel';

interface OrderPosViewProps {
  storeName: string;
  nextOrderNumber: number;
  menuItems: MenuItem[];
  categories: string[];
  menuLoading: boolean;
  cartItems: OrderLineItem[];
  cartItemCount: number;
  itemsSubtotal: number;
  effectiveDeliveryFee: number;
  cartTotal: number;
  quantityByMenuId: Map<string, number>;
  customerOrTable: string;
  onChangeCustomerOrTable: (value: string) => void;
  orderType: OrderType;
  onChangeOrderType: (value: OrderType) => void;
  deliveryAddress: string;
  onChangeDeliveryAddress: (value: string) => void;
  deliveryPhone: string;
  onChangeDeliveryPhone: (value: string) => void;
  deliveryFee: number;
  onChangeDeliveryFee: (value: number) => void;
  paymentMethod: PaymentMethod;
  onChangePaymentMethod: (value: PaymentMethod) => void;
  splitPrimaryMethod: BasePaymentMethod;
  onChangeSplitPrimaryMethod: (value: BasePaymentMethod) => void;
  splitSecondaryMethod: BasePaymentMethod;
  onChangeSplitSecondaryMethod: (value: BasePaymentMethod) => void;
  splitPrimaryAmount: number;
  onChangeSplitPrimaryAmount: (value: number) => void;
  paymentSplit?: PaymentSplit;
  cashDue: number;
  cashReceived: number;
  onChangeCashReceived: (value: number) => void;
  notes: string;
  onChangeNotes: (value: string) => void;
  submittingOrder: boolean;
  seedingMenu: boolean;
  onAddItem: (item: MenuItem) => void;
  onUpdateQuantity: (menuItemId: string, delta: number) => void;
  onUpdateItemNote: (menuItemId: string, note: string) => void;
  onRemoveItem: (menuItemId: string) => void;
  onClearCart: () => void;
  onSubmitOrder: (shouldPrint: boolean) => Promise<void>;
  onSeedSampleMenu: () => Promise<void>;
  onGoToMenu: () => void;
}

export function OrderPosView({
  storeName,
  nextOrderNumber,
  menuItems,
  categories,
  menuLoading,
  cartItems,
  cartItemCount,
  itemsSubtotal,
  effectiveDeliveryFee,
  cartTotal,
  quantityByMenuId,
  customerOrTable,
  onChangeCustomerOrTable,
  orderType,
  onChangeOrderType,
  deliveryAddress,
  onChangeDeliveryAddress,
  deliveryPhone,
  onChangeDeliveryPhone,
  deliveryFee,
  onChangeDeliveryFee,
  paymentMethod,
  onChangePaymentMethod,
  splitPrimaryMethod,
  onChangeSplitPrimaryMethod,
  splitSecondaryMethod,
  onChangeSplitSecondaryMethod,
  splitPrimaryAmount,
  onChangeSplitPrimaryAmount,
  paymentSplit,
  cashDue,
  cashReceived,
  onChangeCashReceived,
  notes,
  onChangeNotes,
  submittingOrder,
  seedingMenu,
  onAddItem,
  onUpdateQuantity,
  onUpdateItemNote,
  onRemoveItem,
  onClearCart,
  onSubmitOrder,
  onSeedSampleMenu,
  onGoToMenu,
}: OrderPosViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const filteredItems = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      const matchesCategory =
        selectedCategory === 'Todas' || item.category === selectedCategory;
      const matchesSearch =
        !normalizedSearch ||
        item.name.toLowerCase().includes(normalizedSearch) ||
        item.category.toLowerCase().includes(normalizedSearch) ||
        item.description.toLowerCase().includes(normalizedSearch);
      return matchesCategory && matchesSearch;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const handleSubmit = async (shouldPrint: boolean) => {
    await onSubmitOrder(shouldPrint);
    setMobileSheetOpen(false);
  };

  const ticketProps = {
    items: cartItems,
    nextOrderNumber,
    customerOrTable,
    onChangeCustomerOrTable,
    orderType,
    onChangeOrderType,
    deliveryAddress,
    onChangeDeliveryAddress,
    deliveryPhone,
    onChangeDeliveryPhone,
    deliveryFee,
    onChangeDeliveryFee,
    paymentMethod,
    onChangePaymentMethod,
    splitPrimaryMethod,
    onChangeSplitPrimaryMethod,
    splitSecondaryMethod,
    onChangeSplitSecondaryMethod,
    splitPrimaryAmount,
    onChangeSplitPrimaryAmount,
    paymentSplit,
    cashDue,
    cashReceived,
    onChangeCashReceived,
    notes,
    onChangeNotes,
    itemsSubtotal,
    effectiveDeliveryFee,
    total: cartTotal,
    submitting: submittingOrder,
    onUpdateQuantity,
    onUpdateItemNote,
    onRemoveItem,
    onClearCart,
    onSubmitOrder: handleSubmit,
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Menu Selection Area */}
        <section className="lg:col-span-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
                Tomar pedido
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500 mt-1">
                <span>{storeName}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums">
                  Próximo consecutivo #{nextOrderNumber}
                </span>
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar plato o bebida..."
                aria-label="Buscar plato o bebida"
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
              />
            </div>
          </div>

          {categories.length > 0 && (
            <div
              role="tablist"
              aria-label="Categorías del menú"
              className="flex items-center gap-1.5 overflow-x-auto pb-1"
            >
              {['Todas', ...categories].map((category) => {
                const isActive = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCategory(category)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-neutral-900 text-white'
                        : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-900 hover:border-neutral-300'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          )}

          {menuLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="h-36 rounded-2xl bg-white border border-neutral-200 p-4 animate-pulse"
                >
                  <div className="h-3 w-20 bg-neutral-100 rounded mb-3" />
                  <div className="h-5 w-3/4 bg-neutral-200 rounded mb-2" />
                  <div className="h-3 w-full bg-neutral-100 rounded mb-5" />
                  <div className="h-5 w-24 bg-neutral-200 rounded" />
                </div>
              ))}
            </div>
          ) : menuItems.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-2xl p-8 sm:p-10 text-center">
              <h2 className="text-lg font-bold text-neutral-900">
                Aún no tienes platos en tu menú
              </h2>
              <p className="text-sm text-neutral-600 max-w-md mx-auto mt-2 mb-6">
                Tu menú se guarda de forma permanente en Firebase y no se borra al cerrar el
                servicio. Puedes cargar un menú de ejemplo colombiano o crear tus propios platos.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onSeedSampleMenu}
                  disabled={seedingMenu}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#C2410C] transition-colors disabled:opacity-60 cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{seedingMenu ? 'Cargando menú...' : 'Cargar menú de ejemplo'}</span>
                </button>
                <button
                  type="button"
                  onClick={onGoToMenu}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm font-semibold hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Crear mi propio menú
                </button>
              </div>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-2xl p-8 text-center">
              <p className="text-sm font-semibold text-neutral-900">
                No encontramos productos con ese filtro
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                Prueba otra palabra o selecciona la categoría Todas.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredItems.map((item) => {
                const qtyInCart = quantityByMenuId.get(item.id) ?? 0;
                const isSelected = qtyInCart > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!item.available}
                    onClick={() => onAddItem(item)}
                    className={`group text-left rounded-2xl p-4 border transition-all min-h-[124px] flex flex-col justify-between ${
                      !item.available
                        ? 'bg-neutral-50 border-neutral-200 opacity-60 cursor-not-allowed'
                        : isSelected
                          ? 'bg-white border-[#EA580C] ring-1 ring-[#EA580C]/20 active:scale-[0.99] cursor-pointer'
                          : 'bg-white border-neutral-200 hover:border-neutral-400 active:scale-[0.99] cursor-pointer'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 mb-1.5">
                        <span className="truncate">{item.category}</span>
                        {!item.available ? (
                          <span className="font-semibold text-red-600 shrink-0">Agotado</span>
                        ) : isSelected ? (
                          <span className="font-mono tabular-nums font-bold text-[#EA580C] shrink-0">
                            ×{qtyInCart} en comanda
                          </span>
                        ) : null}
                      </div>

                      <h3 className="text-base font-semibold text-neutral-900 leading-snug">
                        {item.name}
                      </h3>

                      {item.description && (
                        <p className="text-xs text-neutral-500 line-clamp-2 mt-1 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-2.5 border-t border-neutral-100 flex items-center justify-between">
                      <span className="font-mono tabular-nums text-base font-bold text-neutral-900">
                        {formatCOP(item.price)}
                      </span>
                      {item.available && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] group-hover:translate-x-0.5 transition-transform">
                          <Plus className="w-3.5 h-3.5" />
                          Agregar
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Desktop Sticky Ticket Panel */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-20">
          <OrderTicketPanel {...ticketProps} />
        </aside>
      </div>

      {/* Compact floating mobile trigger when cart has items */}
      {cartItemCount > 0 && !mobileSheetOpen && (
        <div className="lg:hidden fixed bottom-16 left-4 right-4 z-20">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#EA580C] text-white shadow-lg shadow-orange-900/20 flex items-center justify-between gap-3 active:scale-[0.99] transition-transform cursor-pointer"
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <ShoppingBag className="w-4 h-4" />
              Ver comanda ({cartItemCount})
            </span>
            <span className="font-mono tabular-nums text-sm font-bold">
              {formatCOP(cartTotal)}
            </span>
          </button>
        </div>
      )}

      {/* Mobile Bottom Sheet for Order Ticket */}
      {mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div className="w-full p-2" onClick={(e) => e.stopPropagation()}>
            <OrderTicketPanel
              {...ticketProps}
              onCloseMobileSheet={() => setMobileSheetOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
