import {
  CheckCircle2,
  Clock,
  FileBarChart2,
  Flame,
  PackageCheck,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { BasePaymentMethod, DailyOrder, OrderStatus } from '../types/pos';
import {
  BASE_PAYMENT_METHODS,
  formatCOP,
  formatOrderTime,
  NEXT_STATUS_ACTION_LABEL,
  ORDER_STATUS_LABEL,
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
} from '../utils/formatters';

interface DailyOrdersViewProps {
  orders: DailyOrder[];
  stats: {
    totalCount: number;
    activeKitchenCount: number;
    pending: number;
    preparing: number;
    ready: number;
    delivered: number;
    totalRevenue: number;
  };
  nextOrderNumber: number;
  loading: boolean;
  onAdvanceStatus: (order: DailyOrder) => Promise<void>;
  onChangePaymentMethod: (orderId: string, method: BasePaymentMethod) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onPrintOrder: (order: DailyOrder) => void;
  onOpenCloseService: () => void;
  onGoToPos: () => void;
}

type StatusFilter = 'todos' | OrderStatus;

function StatusIndicator({ status }: { status: OrderStatus }) {
  if (status === 'pendiente') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
        <Clock className="w-3.5 h-3.5" />
        {ORDER_STATUS_LABEL[status]}
      </span>
    );
  }
  if (status === 'preparando') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
        <Flame className="w-3.5 h-3.5" />
        {ORDER_STATUS_LABEL[status]}
      </span>
    );
  }
  if (status === 'listo') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5" />
        {ORDER_STATUS_LABEL[status]}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500">
      <PackageCheck className="w-3.5 h-3.5" />
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}

export function DailyOrdersView({
  orders,
  stats,
  nextOrderNumber,
  loading,
  onAdvanceStatus,
  onChangePaymentMethod,
  onDeleteOrder,
  onPrintOrder,
  onOpenCloseService,
  onGoToPos,
}: DailyOrdersViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = statusFilter === 'todos' || order.status === statusFilter;
      const matchesQuery =
        !q ||
        String(order.orderNumber).includes(q) ||
        `#${order.orderNumber}`.includes(q) ||
        order.customerOrTable.toLowerCase().includes(q) ||
        order.items.some((item) => item.name.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [orders, statusFilter, searchQuery]);

  const handleAdvance = async (order: DailyOrder) => {
    setBusyOrderId(order.id);
    try {
      await onAdvanceStatus(order);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleConfirmDelete = async (orderId: string) => {
    setBusyOrderId(orderId);
    try {
      await onDeleteOrder(orderId);
    } finally {
      setBusyOrderId(null);
      setConfirmDeleteId(null);
    }
  };

  const filterTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: 'todos', label: 'Todos', count: stats.totalCount },
    { id: 'pendiente', label: 'Pendientes', count: stats.pending },
    { id: 'preparando', label: 'En preparación', count: stats.preparing },
    { id: 'listo', label: 'Listos', count: stats.ready },
    { id: 'entregado', label: 'Entregados', count: stats.delivered },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Pedidos del día
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Sincronización en vivo con Firebase · Al cerrar servicio se borran estos pedidos y el
            consecutivo vuelve a #1
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCloseService}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm font-semibold hover:bg-neutral-50 transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2"
          >
            <FileBarChart2 className="w-4 h-4" />
            <span>Ver consolidado</span>
          </button>
          <button
            type="button"
            onClick={onOpenCloseService}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-semibold hover:bg-red-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            Cerrar servicio
          </button>
        </div>
      </div>

      {/* Single flat 4-column daily KPI strip */}
      <div className="bg-white border border-neutral-200 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-neutral-200">
        <div className="p-4 sm:p-5">
          <p className="text-xs text-neutral-500">Pedidos hoy</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-neutral-900 mt-1">
            {stats.totalCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-neutral-500">En cocina</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-amber-700 mt-1">
            {stats.activeKitchenCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-neutral-500">Listos para entregar</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-emerald-700 mt-1">
            {stats.ready}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-neutral-500">Ventas del día (COP)</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-neutral-900 mt-1">
            {formatCOP(stats.totalRevenue)}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filtrar pedidos por estado"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {filterTabs.map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-neutral-900 text-white'
                    : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {tab.label}{' '}
                <span className="font-mono tabular-nums opacity-75">({tab.count})</span>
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
            placeholder="Buscar # pedido, mesa o cliente..."
            aria-label="Buscar pedido"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-neutral-200 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
          />
        </div>
      </div>

      {/* Orders Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-56 bg-white border border-neutral-200 rounded-2xl p-5 animate-pulse"
            >
              <div className="h-5 w-28 bg-neutral-200 rounded mb-4" />
              <div className="h-4 w-full bg-neutral-100 rounded mb-2" />
              <div className="h-4 w-2/3 bg-neutral-100 rounded mb-6" />
              <div className="h-10 w-full bg-neutral-200 rounded-xl" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-2xl p-10 text-center">
          <h2 className="text-lg font-bold text-neutral-900">
            No hay pedidos registrados en este turno
          </h2>
          <p className="text-sm text-neutral-600 mt-2 max-w-md mx-auto mb-6">
            El próximo pedido recibirá el consecutivo{' '}
            <span className="font-mono tabular-nums font-bold text-neutral-900">
              #{nextOrderNumber}
            </span>
            . Los pedidos aparecerán aquí al instante para cocina y despacho.
          </p>
          <button
            type="button"
            onClick={onGoToPos}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#C2410C] transition-colors cursor-pointer"
          >
            Tomar primer pedido
          </button>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-neutral-900">
            Sin pedidos en esta vista
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            Cambia el filtro de estado o borra la búsqueda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredOrders.map((order) => {
            const nextActionLabel = NEXT_STATUS_ACTION_LABEL[order.status];
            const isBusy = busyOrderId === order.id;
            const isConfirmingDelete = confirmDeleteId === order.id;

            return (
              <article
                key={order.id}
                className="bg-white border border-neutral-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  {/* Top metadata row */}
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-neutral-100">
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono tabular-nums text-xl font-bold text-neutral-900">
                          #{order.orderNumber}
                        </span>
                        <h3 className="text-base font-semibold text-neutral-900 truncate">
                          {order.customerOrTable}
                        </h3>
                      </div>
                      <p className="text-xs text-neutral-500 mt-1">
                        <span>{ORDER_TYPE_LABEL[order.orderType]}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{PAYMENT_METHOD_LABEL[order.paymentMethod]}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">
                          {formatOrderTime(order.createdAt)}
                        </span>
                      </p>
                    </div>

                    <div className="shrink-0 pt-0.5">
                      <StatusIndicator status={order.status} />
                    </div>
                  </div>

                  {/* Delivery details */}
                  {order.orderType === 'domicilio' &&
                    (order.deliveryAddress || order.deliveryPhone || (order.deliveryFee ?? 0) > 0) && (
                      <div className="rounded-xl bg-neutral-50 border border-neutral-200/80 px-3 py-2 text-xs text-neutral-700 space-y-0.5">
                        {order.deliveryAddress && (
                          <p>
                            <span className="font-semibold text-neutral-900">Dir: </span>
                            {order.deliveryAddress}
                          </p>
                        )}
                        {order.deliveryPhone && (
                          <p>
                            <span className="font-semibold text-neutral-900">Tel: </span>
                            <span className="font-mono tabular-nums">{order.deliveryPhone}</span>
                          </p>
                        )}
                        {(order.deliveryFee ?? 0) > 0 && (
                          <p>
                            <span className="font-semibold text-neutral-900">Envío: </span>
                            <span className="font-mono tabular-nums">
                              {formatCOP(order.deliveryFee ?? 0)}
                            </span>
                          </p>
                        )}
                      </div>
                    )}

                  {/* Line items */}
                  <ul className="space-y-2">
                    {order.items.map((item, idx) => (
                      <li
                        key={`${order.id}-${item.menuItemId}-${idx}`}
                        className="text-sm flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <span className="font-mono tabular-nums font-bold text-neutral-900 mr-1.5">
                            {item.quantity}×
                          </span>
                          <span className="text-neutral-800">{item.name}</span>
                          {item.note && (
                            <p className="text-xs text-neutral-500 italic pl-6 mt-0.5">
                              Nota: {item.note}
                            </p>
                          )}
                        </div>
                        <span className="font-mono tabular-nums text-xs text-neutral-600 shrink-0 pt-0.5">
                          {formatCOP(item.price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {order.notes && (
                    <div className="rounded-xl bg-neutral-50 border border-neutral-200/80 px-3 py-2 text-xs text-neutral-700">
                      <span className="font-semibold text-neutral-900">Cocina: </span>
                      {order.notes}
                    </div>
                  )}

                  {order.paymentMethod === 'mixto' && order.paymentSplit && (
                    <div className="text-xs text-neutral-600 font-mono tabular-nums">
                      {PAYMENT_METHOD_LABEL[order.paymentSplit.primaryMethod]}{' '}
                      {formatCOP(order.paymentSplit.primaryAmount)} +{' '}
                      {PAYMENT_METHOD_LABEL[order.paymentSplit.secondaryMethod]}{' '}
                      {formatCOP(order.paymentSplit.secondaryAmount)}
                    </div>
                  )}
                </div>

                {/* Footer total + controls */}
                <div className="pt-3 border-t border-neutral-100 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-neutral-500">Pago:</span>
                      {order.status !== 'entregado' && order.paymentMethod !== 'mixto' ? (
                        <select
                          aria-label={`Medio de pago pedido #${order.orderNumber}`}
                          value={order.paymentMethod}
                          disabled={isBusy}
                          onChange={(e) =>
                            void onChangePaymentMethod(
                              order.id,
                              e.target.value as BasePaymentMethod
                            )
                          }
                          className="min-h-[32px] px-2 py-1 rounded-lg border border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-800 focus:outline-none focus:border-[#EA580C] cursor-pointer"
                        >
                          {BASE_PAYMENT_METHODS.map((method) => (
                            <option key={method} value={method}>
                              {PAYMENT_METHOD_LABEL[method]}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs font-semibold text-neutral-700">
                          {PAYMENT_METHOD_LABEL[order.paymentMethod]}
                        </span>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-lg font-bold text-neutral-900">
                      {formatCOP(order.total)}
                    </span>
                  </div>

                  {isConfirmingDelete ? (
                    <div className="flex items-center justify-between gap-2 bg-red-50 border border-red-200 rounded-xl p-2.5">
                      <span className="text-xs font-medium text-red-800">
                        ¿Anular pedido #{order.orderNumber}?
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-neutral-700 bg-white border border-neutral-200 cursor-pointer"
                        >
                          No
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleConfirmDelete(order.id)}
                          className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 cursor-pointer"
                        >
                          Sí, anular
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      {nextActionLabel ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAdvance(order)}
                          className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#EA580C] text-white text-xs sm:text-sm font-semibold hover:bg-[#C2410C] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                        >
                          {isBusy ? 'Actualizando...' : nextActionLabel}
                        </button>
                      ) : (
                        <span className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-neutral-100 text-neutral-600 text-xs font-semibold flex items-center justify-center">
                          Pedido entregado
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => onPrintOrder(order)}
                        aria-label={`Imprimir comanda #${order.orderNumber}`}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50 transition-colors cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Imprimir</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(order.id)}
                        aria-label={`Anular pedido #${order.orderNumber}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl border border-neutral-200 bg-white text-neutral-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
