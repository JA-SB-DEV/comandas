import {
  ArrowLeftRight,
  Banknote,
  CreditCard,
  Minus,
  Plus,
  Printer,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { OrderLineItem, OrderType, PaymentMethod, SCHEMA_LIMITS } from '../types/pos';
import { formatCOP, PAYMENT_METHOD_LABEL } from '../utils/formatters';

interface OrderTicketPanelProps {
  items: OrderLineItem[];
  nextOrderNumber: number;
  customerOrTable: string;
  onChangeCustomerOrTable: (value: string) => void;
  orderType: OrderType;
  onChangeOrderType: (value: OrderType) => void;
  paymentMethod: PaymentMethod;
  onChangePaymentMethod: (value: PaymentMethod) => void;
  notes: string;
  onChangeNotes: (value: string) => void;
  total: number;
  submitting: boolean;
  onUpdateQuantity: (menuItemId: string, delta: number) => void;
  onUpdateItemNote: (menuItemId: string, note: string) => void;
  onRemoveItem: (menuItemId: string) => void;
  onClearCart: () => void;
  onSubmitOrder: (shouldPrint: boolean) => void;
  onCloseMobileSheet?: () => void;
}

export function OrderTicketPanel({
  items,
  nextOrderNumber,
  customerOrTable,
  onChangeCustomerOrTable,
  orderType,
  onChangeOrderType,
  paymentMethod,
  onChangePaymentMethod,
  notes,
  onChangeNotes,
  total,
  submitting,
  onUpdateQuantity,
  onUpdateItemNote,
  onRemoveItem,
  onClearCart,
  onSubmitOrder,
  onCloseMobileSheet,
}: OrderTicketPanelProps) {
  const isEmpty = items.length === 0;

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl flex flex-col max-h-[calc(100vh-6rem)]">
      {/* Header */}
      <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-neutral-900">Comanda actual</h2>
          <p className="text-xs text-neutral-500 mt-0.5 font-mono tabular-nums">
            Próximo pedido #{nextOrderNumber}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!isEmpty && (
            <button
              type="button"
              onClick={onClearCart}
              disabled={submitting}
              className="min-h-[36px] px-2.5 text-xs font-medium text-neutral-500 hover:text-red-600 transition-colors cursor-pointer whitespace-nowrap"
            >
              Limpiar
            </button>
          )}
          {onCloseMobileSheet && (
            <button
              type="button"
              onClick={onCloseMobileSheet}
              aria-label="Cerrar comanda"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Order destination controls */}
      <div className="px-5 py-3.5 border-b border-neutral-200 space-y-3">
        <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 rounded-xl">
          <button
            type="button"
            onClick={() => onChangeOrderType('local')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              orderType === 'local'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            En local
          </button>
          <button
            type="button"
            onClick={() => onChangeOrderType('llevar')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              orderType === 'llevar'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Para llevar
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-xl" role="group" aria-label="Método de pago">
          {(
            [
              { id: 'efectivo', icon: Banknote },
              { id: 'transferencia', icon: ArrowLeftRight },
              { id: 'tarjeta', icon: CreditCard },
            ] as const
          ).map(({ id, icon: Icon }) => {
            const active = paymentMethod === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangePaymentMethod(id)}
                className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                  active
                    ? 'bg-white text-neutral-900 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{PAYMENT_METHOD_LABEL[id]}</span>
              </button>
            );
          })}
        </div>

        <div>
          <label htmlFor="customer-or-table" className="sr-only">
            Mesa o nombre del cliente
          </label>
          <input
            id="customer-or-table"
            type="text"
            maxLength={SCHEMA_LIMITS.CUSTOMER_MAX}
            value={customerOrTable}
            onChange={(e) => onChangeCustomerOrTable(e.target.value)}
            placeholder={
              orderType === 'local'
                ? 'Mesa o cliente (ej. Mesa 4, Ana)'
                : 'Nombre del cliente (ej. Carlos)'
            }
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50/70 text-sm text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
          />
        </div>
      </div>

      {/* Items list */}
      <div className="flex-1 overflow-y-auto px-5 py-3 divide-y divide-neutral-100 min-h-[160px]">
        {isEmpty ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-neutral-700">Tu comanda está vacía</p>
            <p className="text-xs text-neutral-500 mt-1">
              Toca los productos del menú para sumarlos aquí.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.menuItemId} className="py-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-neutral-900 leading-snug">
                    {item.name}
                  </p>
                  <p className="font-mono tabular-nums text-xs text-neutral-500 mt-0.5">
                    {formatCOP(item.price)} c/u · Subtotal {formatCOP(item.price * item.quantity)}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Restar ${item.name}`}
                    onClick={() => onUpdateQuantity(item.menuItemId, -1)}
                    className="w-9 h-9 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-700 hover:bg-neutral-100 active:scale-95 transition-transform cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-7 text-center font-mono tabular-nums text-sm font-bold text-neutral-900">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Sumar ${item.name}`}
                    onClick={() => onUpdateQuantity(item.menuItemId, 1)}
                    className="w-9 h-9 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-700 hover:bg-neutral-100 active:scale-95 transition-transform cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Quitar ${item.name}`}
                    onClick={() => onRemoveItem(item.menuItemId)}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                maxLength={SCHEMA_LIMITS.ITEM_NOTE_MAX}
                value={item.note}
                onChange={(e) => onUpdateItemNote(item.menuItemId, e.target.value)}
                placeholder="Nota rápida (ej. sin cebolla, salsa aparte)"
                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200/80 bg-neutral-50 text-xs text-neutral-700 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:border-[#EA580C]"
              />
            </div>
          ))
        )}
      </div>

      {/* Footer summary + submit actions */}
      <div className="px-5 py-4 border-t border-neutral-200 bg-neutral-50/60 rounded-b-2xl space-y-3">
        <div>
          <label htmlFor="order-general-notes" className="sr-only">
            Observaciones generales para cocina
          </label>
          <input
            id="order-general-notes"
            type="text"
            maxLength={SCHEMA_LIMITS.ORDER_NOTES_MAX}
            value={notes}
            onChange={(e) => onChangeNotes(e.target.value)}
            placeholder="Nota general para cocina (opcional)"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
          />
        </div>

        <div className="flex items-baseline justify-between pt-1">
          <span className="text-sm font-medium text-neutral-600">Total COP</span>
          <span className="font-mono tabular-nums text-2xl font-bold text-neutral-900">
            {formatCOP(total)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isEmpty || submitting}
            onClick={() => onSubmitOrder(true)}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#C2410C] active:scale-[0.99] transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>{submitting ? 'Enviando...' : 'Enviar e imprimir'}</span>
          </button>

          <button
            type="button"
            disabled={isEmpty || submitting}
            onClick={() => onSubmitOrder(false)}
            className="min-h-[48px] px-4 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm font-semibold hover:bg-neutral-100 active:scale-[0.99] transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Send className="w-4 h-4 shrink-0" />
            <span>Solo enviar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
