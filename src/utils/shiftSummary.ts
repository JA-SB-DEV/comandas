import {
  DailyOrder,
  DailySummaryReport,
  ProductSalesRow,
  RappiInvoice,
} from '../types/pos';
import { formatOrderDateTime } from './formatters';

export function buildDailySummaryReport(
  orders: DailyOrder[],
  rappiInvoices: RappiInvoice[],
  storeName: string,
  serviceDate: string,
  lastOrderNumber: number
): DailySummaryReport {
  const productMap = new Map<string, ProductSalesRow>();

  let deliveredOrders = 0;
  let totalUnitsSold = 0;
  let deliveryOrdersCount = 0;
  let totalDeliveryFees = 0;
  let totalRevenue = 0;

  for (const order of orders) {
    totalRevenue += order.total;
    if (order.status === 'entregado') {
      deliveredOrders += 1;
    }

    if (order.orderType === 'domicilio') {
      deliveryOrdersCount += 1;
      totalDeliveryFees += Math.max(0, Math.round(order.deliveryFee ?? 0));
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

  let totalRappiRevenue = 0;
  for (const invoice of rappiInvoices) {
    const safeAmount = Math.max(0, Math.round(invoice.amount));
    totalRappiRevenue += safeAmount;
    totalRevenue += safeAmount;
  }

  const productSales = Array.from(productMap.values()).sort((a, b) => {
    if (b.quantitySold !== a.quantitySold) return b.quantitySold - a.quantitySold;
    if (b.revenue !== a.revenue) return b.revenue - a.revenue;
    return a.name.localeCompare(b.name, 'es');
  });

  return {
    storeName,
    serviceDate,
    closedAt: new Date(),
    totalOrders: orders.length,
    deliveredOrders,
    pendingOrders: orders.length - deliveredOrders,
    totalUnitsSold,
    deliveryOrdersCount,
    totalDeliveryFees,
    rappiInvoicesCount: rappiInvoices.length,
    totalRappiRevenue,
    rappiInvoices,
    totalRevenue,
    lastOrderNumber,
    productSales,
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
    ['Comandas local y domicilios', summary.totalOrders],
    ['Pedidos Rappi', summary.rappiInvoicesCount],
    ['Total unidades (menu)', summary.totalUnitsSold],
    ['Total domicilios (envios)', summary.totalDeliveryFees],
    ['Gran total COP', summary.totalRevenue],
    [],
    ['DETALLE POR PRODUCTO'],
    ['Producto', 'Cantidad', 'Total COP'],
    ...summary.productSales.map((item) => [item.name, item.quantitySold, item.revenue]),
  ];

  if (summary.totalDeliveryFees > 0) {
    rows.push(['Envios a domicilio', summary.deliveryOrdersCount, summary.totalDeliveryFees]);
  }

  if (summary.rappiInvoices.length > 0) {
    rows.push([], ['PEDIDOS RAPPI'], ['Producto / Descripcion', 'Cantidad', 'Valor COP']);
    for (const inv of summary.rappiInvoices) {
      rows.push([inv.product, 1, inv.amount]);
    }
    rows.push(['Subtotal Rappi', summary.rappiInvoicesCount, summary.totalRappiRevenue]);
  }

  rows.push([], ['GRAN TOTAL DEL TURNO', '', summary.totalRevenue]);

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
