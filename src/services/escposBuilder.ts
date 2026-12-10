import { DailyOrder, DailySummaryReport, PaperWidth } from '../types/pos';
import { PrinterEncoding, PrinterSettings } from '../types/printer';
import {
  formatCOP,
  formatOrderDateTime,
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
} from '../utils/formatters';

const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;

// CP858 character table mapping for common Spanish & currency symbols
const CP858_MAP: Record<string, number> = {
  á: 0xa0,
  é: 0x82,
  í: 0xa1,
  ó: 0xa2,
  ú: 0xa3,
  ñ: 0xa4,
  Ñ: 0xa5,
  Á: 0xb5,
  É: 0x90,
  Í: 0xd6,
  Ó: 0xe0,
  Ú: 0xe9,
  ü: 0x81,
  Ü: 0x9a,
  '¿': 0xa8,
  '¡': 0xad,
  '°': 0xf8,
  '€': 0xd5,
};

function sanitizeSpaces(text: string): string {
  return text
    .replace(/[\u00A0\u202F]/g, ' ')
    .replace(/[·•]/g, '-')
    .replace(/[→]/g, '->')
    .replace(/[—–]/g, '-');
}

function stripDiacritics(text: string): string {
  return sanitizeSpaces(text)
    .replace(/¿/g, '')
    .replace(/¡/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7e]/g, ' ');
}

function encodeTextBytes(text: string, encoding: PrinterEncoding): number[] {
  if (encoding === 'ascii') {
    const clean = stripDiacritics(text);
    const bytes: number[] = [];
    for (let i = 0; i < clean.length; i += 1) {
      bytes.push(clean.charCodeAt(i) & 0x7f);
    }
    return bytes;
  }

  const normalized = sanitizeSpaces(text);
  const bytes: number[] = [];
  for (const ch of normalized) {
    const code = ch.charCodeAt(0);
    if (code >= 0x20 && code <= 0x7e) {
      bytes.push(code);
    } else if (CP858_MAP[ch] !== undefined) {
      bytes.push(CP858_MAP[ch]);
    } else {
      const fallback = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const fbCode = fallback.charCodeAt(0);
      bytes.push(fbCode >= 0x20 && fbCode <= 0x7e ? fbCode : 0x20);
    }
  }
  return bytes;
}

function getColumns(paperWidth: PaperWidth): number {
  return paperWidth === '58mm' ? 32 : 48;
}

function wrapText(text: string, maxWidth: number): string[] {
  const clean = sanitizeSpaces(text).trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (word.length > maxWidth) {
      if (current) {
        lines.push(current);
        current = '';
      }
      for (let i = 0; i < word.length; i += maxWidth) {
        lines.push(word.slice(i, i + maxWidth));
      }
      continue;
    }

    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }

  if (current) lines.push(current);
  return lines;
}

class EscPosWriter {
  private readonly buffer: number[] = [];
  private readonly cols: number;
  private readonly encoding: PrinterEncoding;

  constructor(paperWidth: PaperWidth, encoding: PrinterEncoding) {
    this.cols = getColumns(paperWidth);
    this.encoding = encoding;
    // Initialize printer (ESC @)
    this.push(ESC, 0x40);
    // Select PC858 codepage (ESC t 19) when using Spanish accents
    if (encoding === 'pc858') {
      this.push(ESC, 0x74, 0x13);
    }
  }

  push(...bytes: number[]): this {
    this.buffer.push(...bytes);
    return this;
  }

  align(mode: 'left' | 'center' | 'right'): this {
    const code = mode === 'center' ? 1 : mode === 'right' ? 2 : 0;
    return this.push(ESC, 0x61, code);
  }

  bold(enabled: boolean): this {
    return this.push(ESC, 0x45, enabled ? 1 : 0);
  }

  size(widthScale: 1 | 2, heightScale: 1 | 2): this {
    const n = ((widthScale - 1) << 4) | (heightScale - 1);
    return this.push(GS, 0x21, n);
  }

  line(text = ''): this {
    if (text) {
      this.buffer.push(...encodeTextBytes(text, this.encoding));
    }
    return this.push(LF);
  }

  wrappedLines(text: string, prefix = ''): this {
    const available = Math.max(8, this.cols - prefix.length);
    const wrapped = wrapText(text, available);
    wrapped.forEach((segment, index) => {
      const lead = index === 0 ? prefix : ' '.repeat(prefix.length);
      this.line(`${lead}${segment}`);
    });
    return this;
  }

  columns(left: string, right: string): this {
    const cleanLeft = sanitizeSpaces(left);
    const cleanRight = sanitizeSpaces(right);
    const maxLeft = this.cols - cleanRight.length - 1;

    if (maxLeft <= 4) {
      this.wrappedLines(cleanLeft);
      this.align('right').line(cleanRight).align('left');
      return this;
    }

    const leftLines = wrapText(cleanLeft, maxLeft);
    if (leftLines.length === 0) {
      const pad = ' '.repeat(Math.max(1, this.cols - cleanRight.length));
      return this.line(`${pad}${cleanRight}`);
    }

    const first = leftLines[0];
    const spaces = Math.max(1, this.cols - first.length - cleanRight.length);
    this.line(`${first}${' '.repeat(spaces)}${cleanRight}`);

    for (let i = 1; i < leftLines.length; i += 1) {
      this.line(leftLines[i]);
    }
    return this;
  }

  divider(char = '-'): this {
    return this.line(char.repeat(this.cols));
  }

  feed(lines: number): this {
    const count = Math.max(0, Math.min(10, Math.round(lines)));
    for (let i = 0; i < count; i += 1) {
      this.push(LF);
    }
    return this;
  }

  cashDrawer(): this {
    // Standard ESC p 0 25 250 pulse for RJ11 cash drawer
    return this.push(ESC, 0x70, 0x00, 0x19, 0xfa);
  }

  cut(): this {
    // GS V 66 0 (Feed and partial cut - most widely supported)
    return this.push(GS, 0x56, 0x42, 0x00);
  }

  toUint8Array(): Uint8Array {
    return new Uint8Array(this.buffer);
  }
}

function getCashPortion(order: DailyOrder): number {
  if (order.paymentMethod === 'efectivo') return order.total;
  if (order.paymentMethod === 'mixto' && order.paymentSplit) {
    if (order.paymentSplit.primaryMethod === 'efectivo') {
      return order.paymentSplit.primaryAmount;
    }
    if (order.paymentSplit.secondaryMethod === 'efectivo') {
      return order.paymentSplit.secondaryAmount;
    }
  }
  return 0;
}

export function buildOrderComandaEscPos(
  order: DailyOrder,
  storeName: string,
  settings: PrinterSettings
): Uint8Array {
  const writer = new EscPosWriter(settings.paperWidth, settings.encoding);

  // Header
  writer
    .align('center')
    .bold(true)
    .size(1, 2)
    .wrappedLines(storeName.toUpperCase())
    .size(1, 1)
    .bold(false)
    .line('COMANDA DE COCINA')
    .bold(true)
    .size(2, 2)
    .line(`PEDIDO #${order.orderNumber}`)
    .size(1, 1)
    .bold(false)
    .align('left')
    .divider('=');

  // Metadata
  writer
    .columns('Fecha:', formatOrderDateTime(order.createdAt))
    .bold(true)
    .columns('Tipo:', ORDER_TYPE_LABEL[order.orderType].toUpperCase())
    .columns('Pago:', PAYMENT_METHOD_LABEL[order.paymentMethod].toUpperCase())
    .bold(false);

  if (order.paymentMethod === 'mixto' && order.paymentSplit) {
    writer
      .columns(
        `  - ${PAYMENT_METHOD_LABEL[order.paymentSplit.primaryMethod]}:`,
        formatCOP(order.paymentSplit.primaryAmount)
      )
      .columns(
        `  - ${PAYMENT_METHOD_LABEL[order.paymentSplit.secondaryMethod]}:`,
        formatCOP(order.paymentSplit.secondaryAmount)
      );
  }

  writer.bold(true).columns('Mesa/Cliente:', order.customerOrTable).bold(false);

  if (order.orderType === 'domicilio') {
    if (order.deliveryAddress) {
      writer.wrappedLines(order.deliveryAddress, 'Dir: ');
    }
    if (order.deliveryPhone) {
      writer.bold(true).columns('Tel:', order.deliveryPhone).bold(false);
    }
  }

  // Items
  writer.divider('-').bold(true).columns('CANT / PRODUCTO', 'SUBTOTAL').bold(false).divider('-');

  for (const item of order.items) {
    writer
      .bold(true)
      .columns(`${item.quantity}x ${item.name}`, formatCOP(item.price * item.quantity))
      .bold(false);
    if (item.note) {
      writer.wrappedLines(item.note, '  * ');
    }
  }

  if (order.orderType === 'domicilio' && (order.deliveryFee ?? 0) > 0) {
    writer
      .divider('-')
      .columns('Envío domicilio', formatCOP(order.deliveryFee ?? 0));
  }

  // General order notes
  if (order.notes) {
    writer.divider('-').bold(true).line('OBSERVACIONES:').bold(false).wrappedLines(order.notes);
  }

  // Totals & change
  writer
    .divider('=')
    .bold(true)
    .size(1, 2)
    .columns('TOTAL COP', formatCOP(order.total))
    .size(1, 1)
    .bold(false);

  const cashPortion = getCashPortion(order);
  if (order.cashReceived && order.cashReceived > 0 && cashPortion > 0) {
    writer.columns('Efectivo recibido:', formatCOP(order.cashReceived));
    const change = order.cashReceived - cashPortion;
    if (change >= 0) {
      writer.bold(true).columns('Devuelta:', formatCOP(change)).bold(false);
    }
  }

  // Footer
  writer
    .divider('-')
    .align('center')
    .line('Gracias por su pedido')
    .align('left')
    .feed(settings.feedLines);

  if (settings.openCashDrawer && cashPortion > 0) {
    writer.cashDrawer();
  }
  if (settings.autoCut) {
    writer.cut();
  }

  return writer.toUint8Array();
}

export function buildSummaryEscPos(
  summary: DailySummaryReport,
  settings: PrinterSettings
): Uint8Array {
  const writer = new EscPosWriter(settings.paperWidth, settings.encoding);

  writer
    .align('center')
    .bold(true)
    .size(1, 2)
    .wrappedLines(summary.storeName.toUpperCase())
    .line('CONSOLIDADO DE TURNO')
    .size(1, 1)
    .bold(false)
    .line(formatOrderDateTime(summary.closedAt))
    .align('left')
    .divider('=');

  writer
    .columns('Jornada:', summary.serviceDate)
    .columns('Pedidos local/dom.:', String(summary.totalOrders))
    .columns('Facturas Rappi:', String(summary.rappiInvoicesCount))
    .columns('Último consecutivo:', `#${summary.lastOrderNumber}`)
    .divider('-');

  writer.bold(true).line('RECAUDO POR MEDIO DE PAGO').bold(false);
  for (const entry of summary.paymentBreakdown) {
    writer
      .bold(entry.total > 0)
      .columns(`${entry.label} (${entry.orderCount})`, formatCOP(entry.total))
      .bold(false);
  }

  writer.divider('-').bold(true).columns('PRODUCTOS / VENTAS', 'TOTAL').bold(false).divider('-');

  if (
    summary.productSales.length === 0 &&
    summary.totalDeliveryFees === 0 &&
    summary.rappiInvoices.length === 0
  ) {
    writer.align('center').line('Sin ventas registradas').align('left');
  } else {
    for (const row of summary.productSales) {
      writer.columns(`${row.quantitySold}x ${row.name}`, formatCOP(row.revenue));
    }
    if (summary.totalDeliveryFees > 0) {
      writer.columns(
        `${summary.deliveryOrdersCount}x Envíos domicilio`,
        formatCOP(summary.totalDeliveryFees)
      );
    }
    for (const inv of summary.rappiInvoices) {
      writer.columns(`Rappi: ${inv.product}`, formatCOP(inv.amount));
    }
  }

  writer
    .divider('=')
    .bold(true)
    .size(1, 2)
    .columns('GRAN TOTAL COP', formatCOP(summary.totalRevenue))
    .size(1, 1)
    .bold(false)
    .divider('-')
    .align('center')
    .line('Fin de turno - Comanda Fácil')
    .align('left')
    .feed(settings.feedLines);

  if (settings.autoCut) {
    writer.cut();
  }

  return writer.toUint8Array();
}

export function buildTestTicketEscPos(
  storeName: string,
  settings: PrinterSettings
): Uint8Array {
  const writer = new EscPosWriter(settings.paperWidth, settings.encoding);

  writer
    .align('center')
    .bold(true)
    .size(1, 2)
    .wrappedLines(storeName.toUpperCase())
    .size(1, 1)
    .line('PRUEBA DE IMPRESORA TÉRMICA')
    .bold(false)
    .align('left')
    .divider('=')
    .columns('Conexión:', settings.transport === 'serial' ? 'Serial / COM' : 'USB Directo')
    .columns('Papel:', settings.paperWidth)
    .columns('Codificación:', settings.encoding === 'pc858' ? 'Español PC858' : 'ASCII')
    .divider('-')
    .line('Acentos: á é í ó ú ñ Ñ ¿¡')
    .columns('1x Hamburguesa especial', formatCOP(25000))
    .columns('1x Limonada natural', formatCOP(8000))
    .divider('=')
    .bold(true)
    .columns('TOTAL PRUEBA', formatCOP(33000))
    .bold(false)
    .divider('-')
    .align('center')
    .line('Conexión ESC/POS exitosa')
    .align('left')
    .feed(settings.feedLines);

  if (settings.autoCut) {
    writer.cut();
  }

  return writer.toUint8Array();
}

export function buildCashDrawerPulseEscPos(): Uint8Array {
  return new Uint8Array([ESC, 0x40, ESC, 0x70, 0x00, 0x19, 0xfa]);
}
