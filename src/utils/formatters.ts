import {
  BasePaymentMethod,
  ConsolidationPaymentKey,
  OrderStatus,
  OrderType,
  PaymentMethod,
} from '../types/pos';

const copFormatter = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

export function formatCOP(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `$ ${copFormatter.format(safeAmount)}`;
}

export function parseCOPInput(raw: string): number {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getTodayServiceDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatOrderTime(date: Date | null): string {
  if (!date) return 'Ahora';
  return new Intl.DateTimeFormat('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatOrderDateTime(date: Date | null): string {
  const target = date ?? new Date();
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(target);
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  local: 'En local',
  llevar: 'Para llevar',
  domicilio: 'Domicilio',
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pendiente: 'Pendiente',
  preparando: 'En preparación',
  listo: 'Listo',
  entregado: 'Entregado',
};

export const NEXT_ORDER_STATUS: Record<OrderStatus, OrderStatus | null> = {
  pendiente: 'preparando',
  preparando: 'listo',
  listo: 'entregado',
  entregado: null,
};

export const NEXT_STATUS_ACTION_LABEL: Record<OrderStatus, string | null> = {
  pendiente: 'Iniciar preparación',
  preparando: 'Marcar listo',
  listo: 'Marcar entregado',
  entregado: null,
};

export const BASE_PAYMENT_METHODS: BasePaymentMethod[] = [
  'efectivo',
  'transferencia',
  'tarjeta',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'efectivo',
  'transferencia',
  'tarjeta',
  'mixto',
];

export const CONSOLIDATION_PAYMENT_KEYS: ConsolidationPaymentKey[] = [
  'efectivo',
  'transferencia',
  'tarjeta',
  'rappi',
];

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
  mixto: 'Mixto',
};

export const CONSOLIDATION_PAYMENT_LABEL: Record<ConsolidationPaymentKey, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
  rappi: 'Rappi',
};

export const COLOMBIAN_QUICK_BILLS = [20000, 50000, 100000] as const;
