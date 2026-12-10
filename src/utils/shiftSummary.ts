import {
  DailyOrder,
  DailySummaryReport,
  PaymentMethod,
  PaymentMethodSummary,
  ProductSalesRow,
} from '../types/pos';
import {
  formatOrderDateTime,
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHODS,
} from './formatters';

export function buildDailySummaryReport(
  orders: DailyOrder[],
  storeName: string,
  serviceDate: string,
  lastOrderNumber: number
): DailySummaryReport {
  const productMap = new Map<string, ProductSalesRow>();
  const paymentMap = new Map<PaymentMethod, PaymentMethodSummary>(
    PAYMENT_METHODS.map((method) => [
      method,
      {
        method,
        label: PAYMENT_METHOD_LABEL[method],
        orderCount: 0,
        total: 0,
      },
    ])
  );

  let deliveredOrders = 0;
  let totalUnitsSold = 0;
  let totalRevenue = 0;

  for (const order of orders) {
    totalRevenue += order.total;
    if (order.status === 'entregado') {
      deliveredOrders += 1;
    }

    const method: PaymentMethod = PAYMENT_METHODS.includes(order.paymentMethod)
      ? order.paymentMethod
      : 'efectivo';
    const paymentEntry = paymentMap.get(method);
    if (paymentEntry) {
      paymentEntry.orderCount += 1;
      paymentEntry.total += order.total;
    }

    for (const item of order.items) {
      const qty = Math.max(0, Math.round(item.quantity));
      const lineRevenue = Math.max(0, Math.round(item.price)) * qty;
      totalUnitsSold += qty;

      const key = item.menuItemId || item.name.trim().toLowerCase();
      const existing = productMap.get(key);
      if (existing) {
        existing.quantitySold += qty;
        existing.revenue += lineRevenue;
      } else {
        productMap.set(key, {
          key,
          name: item.name,
          quantitySold: qty,
          revenue: lineRevenue,
        });
      }
    }
  }

  const productSales = Array.from(productMap.values()).sort((a, b) => {
    if (b.quantitySold !== a.quantitySold) return b.quantitySold - a.quantitySold;
    if (b.revenue !== a.revenue) return b.revenue - a.revenue;
    return a.name.localeCompare(b.name, 'es');
  });

  const paymentBreakdown = PAYMENT_METHODS.map((method) => paymentMap.get(method)!);

  return {
    storeName,
    serviceDate,
    closedAt: new Date(),
    totalOrders: orders.length,
    deliveredOrders,
    pendingOrders: orders.length - deliveredOrders,
    totalUnitsSold,
    totalRevenue,
    lastOrderNumber,
    productSales,
    paymentBreakdown,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadShiftSummaryCSV(summary: DailySummaryReport): void {
  const rows: (string | number)[][] = [
    ['CONSOLIDADO DE FIN DE TURNO'],
    ['Local', summary.storeName],
    ['Jornada', summary.serviceDate],
    ['Generado', formatOrderDateTime(summary.closedAt)],
    ['Total pedidos', summary.totalOrders],
    ['Total unidades vendidas', summary.totalUnitsSold],
    ['Gran total COP', summary.totalRevenue],
    [],
    ['DESGLOSE POR MEDIO DE PAGO'],
    ['Medio de pago', 'Pedidos', 'Total COP'],
    ...summary.paymentBreakdown.map((p) => [p.label, p.orderCount, p.total]),
    [],
    ['VENTAS POR PRODUCTO'],
    ['Producto', 'Cantidad vendida', 'Total COP'],
    ...summary.productSales.map((item) => [item.name, item.quantitySold, item.revenue]),
    ['GRAN TOTAL', summary.totalUnitsSold, summary.totalRevenue],
  ];

  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `consolidado-turno-${summary.serviceDate}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
