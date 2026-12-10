export type OrderType = 'local' | 'llevar';

export type PaymentMethod = 'efectivo' | 'transferencia' | 'tarjeta';

export type OrderStatus = 'pendiente' | 'preparando' | 'listo' | 'entregado';

export type AppView = 'pos' | 'orders' | 'menu';

export type PaperWidth = '80mm' | '58mm';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const SCHEMA_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  MENU_NAME_MAX: 80,
  MENU_CATEGORY_MAX: 40,
  MENU_DESCRIPTION_MAX: 200,
  PRICE_MAX: 100_000_000,
  STORE_NAME_MAX: 60,
  CUSTOMER_MAX: 60,
  ORDER_NOTES_MAX: 200,
  ITEM_NOTE_MAX: 120,
  ORDER_ITEMS_MAX: 30,
  ITEM_QTY_MAX: 99,
  ORDER_TOTAL_MAX: 500_000_000,
} as const;

export const LOCAL_STORE_ID = 'local_principal';

export const DEFAULT_STORE_NAME = 'Mi Local de Comidas';

export const DEFAULT_CATEGORIES = [
  'Hamburguesas',
  'Perros y Salchipapas',
  'Platos Fuertes',
  'Acompañamientos',
  'Bebidas',
  'Postres',
] as const;

export interface MenuItem {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  description: string;
  price: number;
  available: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface MenuItemDraft {
  name: string;
  category: string;
  description: string;
  price: number;
  available: boolean;
}

export interface OrderLineItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  note: string;
}

export interface DailyOrder {
  id: string;
  ownerId: string;
  orderNumber: number;
  customerOrTable: string;
  orderType: OrderType;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  items: OrderLineItem[];
  notes: string;
  total: number;
  serviceDate: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ServiceCounter {
  ownerId: string;
  storeName: string;
  currentOrderNumber: number;
  serviceDate: string;
  updatedAt: Date | null;
}

export interface ProductSalesRow {
  key: string;
  name: string;
  quantitySold: number;
  revenue: number;
}

export interface PaymentMethodSummary {
  method: PaymentMethod;
  label: string;
  orderCount: number;
  total: number;
}

export interface DailySummaryReport {
  storeName: string;
  serviceDate: string;
  closedAt: Date;
  totalOrders: number;
  deliveredOrders: number;
  pendingOrders: number;
  totalUnitsSold: number;
  totalRevenue: number;
  lastOrderNumber: number;
  productSales: ProductSalesRow[];
  paymentBreakdown: PaymentMethodSummary[];
}
