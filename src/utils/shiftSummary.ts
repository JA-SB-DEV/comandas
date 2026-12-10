import {
  BasePaymentMethod,
  ConsolidationPaymentKey,
  DailyOrder,
  DailySummaryReport,
  PaymentMethodSummary,
  ProductSalesRow,
  RappiInvoice,
} from '../types/pos';
import {
  BASE_PAYMENT_METHODS,
  CONSOLIDATION_PAYMENT_KEYS,
  CONSOLIDATION_PAYMENT_LABEL,
  formatOrderDateTime,
} from './formatters';

export function buildDailySummaryReport(
  orders: DailyOrder[],
  rappiInvoices: RappiInvoice[],
  storeName: string,
  serviceDate: string,
  lastOrderNumber: number
): DailySummaryReport {
  const productMap = new Map<string, ProductSalesRow>();
  const paymentMap = new Map<ConsolidationPaymentKey, PaymentMethodSummary>(
    CONSOLIDATION_PAYMENT_KEYS.map((method) => [
      method,
      {
        method,
        label: CONSOLIDATION_PAYMENT_LABEL[method],
        orderCount: 0,
        total: 0,
      },
    ])
  );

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

    if (order.paymentMethod === 'mixto' && order.paymentSplit) {
      const { primaryMethod, primaryAmount, secondaryMethod, secondaryAmount } = order.paymentSplit;
      const primaryEntry = paymentMap.get(primaryMethod);
      const secondaryEntry = paymentMap.get(secondaryMethod);
      if (primaryEntry && primaryAmount > 0) {
        primaryEntry.orderCount += 1;
        primaryEntry.total += primaryAmount;
      }
      if (secondaryEntry && secondaryAmount > 0) {
        secondaryEntry.orderCount += 1;
        secondaryEntry.total += secondaryAmount;
      }
    } else {
      const safeMethod: BasePaymentMethod = BASE_PAYMENT_METHODS.includes(
        order.paymentMethod as BasePaymentMethod
      )
        ? (order.paymentMethod as BasePaymentMethod)
        : 'efectivo';
      const paymentEntry = paymentMap.get(safeMethod);
      if (paymentEntry) {
        paymentEntry.orderCount += 1;
        paymentEntry.total += order.total;
      }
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
  const rappiPaymentEntry = paymentMap.get('rappi');
  for (const invoice of rappiInvoices) {
    const safeAmount = Math.max(0, Math.round(invoice.amount));
    totalRappiRevenue += safeAmount;
    totalRevenue += safeAmount;
    if (rappiPaymentEntry) {
      rappiPaymentEntry.orderCount += 1;
      rappiPaymentEntry.total += safeAmount;
    }
  }

  const productSales = Array.from(productMap.values()).sort((a, b) => {
    if (b.quantitySold !== a.quantitySold) return b.quantitySold - a.quantitySold;
    if (b.revenue !== a.revenue) return b.revenue - a.revenue;
    return a.name.localeCompare(b.name, 'es');
  });

  const paymentBreakdown = CONSOLIDATION_PAYMENT_KEYS.map((key) => paymentMap.get(key)!);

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
    ['Pedidos local y domicilios', summary.totalOrders],
    ['Facturas Rappi', summary.rappiInvoicesCount],
    ['Total unidades vendidas (menu)', summary.totalUnitsSold],
    ['Total domicilios (envios)', summary.totalDeliveryFees],
    ['Gran total COP', summary.totalRevenue],
    [],
    ['DESGLOSE POR MEDIO DE PAGO'],
    ['Medio de pago', 'Movimientos', 'Total COP'],
    ...summary.paymentBreakdown.map((p) => [p.label, p.orderCount, p.total]),
    [],
    ['VENTAS POR PRODUCTO'],
    ['Producto', 'Cantidad vendida', 'Total COP'],
    ...summary.productSales.map((item) => [item.name, item.quantitySold, item.revenue]),
  ];

  if (summary.totalDeliveryFees > 0) {
    rows.push(['Envios a domicilio', summary.deliveryOrdersCount, summary.totalDeliveryFees]);
  }

  if (summary.rappiInvoices.length > 0) {
    rows.push([], ['FACTURAS RAPPI'], ['Producto / Factura', 'Cantidad', 'Valor COP']);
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
