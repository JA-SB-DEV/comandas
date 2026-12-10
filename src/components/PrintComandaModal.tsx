import { PlugZap, Printer, Settings2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DailyOrder, DailySummaryReport, PaperWidth } from '../types/pos';
import {
  formatCOP,
  formatOrderDateTime,
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
} from '../utils/formatters';

export type PrintTarget =
  | { kind: 'order'; order: DailyOrder }
  | { kind: 'summary'; summary: DailySummaryReport };

interface PrintComandaModalProps {
  target: PrintTarget | null;
  storeName: string;
  defaultPaperWidth: PaperWidth;
  directPrinterConnected: boolean;
  directPrinting: boolean;
  onDirectPrint: (target: PrintTarget) => Promise<void>;
  onOpenPrinterSettings: () => void;
  onClose: () => void;
}

export function PrintComandaModal({
  target,
  storeName,
  defaultPaperWidth,
  directPrinterConnected,
  directPrinting,
  onDirectPrint,
  onOpenPrinterSettings,
  onClose,
}: PrintComandaModalProps) {
  const [paperWidth, setPaperWidth] = useState<PaperWidth>(defaultPaperWidth);

  useEffect(() => {
    setPaperWidth(defaultPaperWidth);
  }, [defaultPaperWidth]);

  if (!target) return null;

  const handleBrowserPrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-modal-title"
        className="w-full max-w-md bg-white border border-neutral-200 rounded-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header (hidden on print) */}
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
          <div>
            <h2 id="print-modal-title" className="text-base font-bold text-neutral-900">
              {target.kind === 'order'
                ? `Imprimir comanda #${target.order.orderNumber}`
                : 'Imprimir consolidado de turno'}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Compatible con impresora térmica y estándar
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista de impresión"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Paper width selector */}
        <div className="px-5 py-3 bg-neutral-50 border-b border-neutral-200 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-neutral-600">Formato de papel</span>
          <div className="flex items-center gap-1 p-1 bg-neutral-200/70 rounded-lg">
            {(['80mm', '58mm'] as PaperWidth[]).map((width) => (
              <button
                key={width}
                type="button"
                onClick={() => setPaperWidth(width)}
                className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  paperWidth === width
                    ? 'bg-white text-neutral-900 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Tirilla {width}
              </button>
            ))}
          </div>
        </div>

        {/* Printable Ticket Area */}
        <div className="flex-1 overflow-y-auto p-5 bg-neutral-100/70 flex justify-center">
          <div
            id="printable-comanda-root"
            data-paper-width={paperWidth}
            className={`bg-white text-black font-mono border border-neutral-300 shadow-xs p-4 w-full ${
              paperWidth === '58mm' ? 'max-w-[240px] text-[11px]' : 'max-w-[320px] text-xs'
            }`}
          >
            {target.kind === 'order' ? (
              <div className="space-y-3">
                <div className="text-center border-b border-dashed border-black pb-2.5">
                  <p className="font-bold text-sm uppercase tracking-tight">{storeName}</p>
                  <p className="text-[11px] mt-0.5">COMANDA DE COCINA</p>
                  <p className="text-2xl font-extrabold tabular-nums mt-1.5">
                    PEDIDO #{target.order.orderNumber}
                  </p>
                </div>

                <div className="space-y-1 border-b border-dashed border-black pb-2.5">
                  <div className="flex justify-between gap-2">
                    <span>Fecha:</span>
                    <span className="tabular-nums text-right">
                      {formatOrderDateTime(target.order.createdAt)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Tipo:</span>
                    <span className="font-bold uppercase">
                      {ORDER_TYPE_LABEL[target.order.orderType]}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Pago:</span>
                    <span className="font-bold uppercase">
                      {PAYMENT_METHOD_LABEL[target.order.paymentMethod]}
                    </span>
                  </div>
                  {target.order.paymentMethod === 'mixto' && target.order.paymentSplit && (
                    <div className="text-[11px] space-y-0.5 pt-0.5">
                      <div className="flex justify-between gap-2">
                        <span>- {PAYMENT_METHOD_LABEL[target.order.paymentSplit.primaryMethod]}:</span>
                        <span className="tabular-nums">
                          {formatCOP(target.order.paymentSplit.primaryAmount)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span>- {PAYMENT_METHOD_LABEL[target.order.paymentSplit.secondaryMethod]}:</span>
                        <span className="tabular-nums">
                          {formatCOP(target.order.paymentSplit.secondaryAmount)}
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span>Mesa/Cliente:</span>
                    <span className="font-bold text-right">{target.order.customerOrTable}</span>
                  </div>
                  {target.order.orderType === 'domicilio' && target.order.deliveryAddress && (
                    <div>
                      <span className="font-bold">Dir: </span>
                      <span>{target.order.deliveryAddress}</span>
                    </div>
                  )}
                  {target.order.orderType === 'domicilio' && target.order.deliveryPhone && (
                    <div className="flex justify-between gap-2">
                      <span>Tel:</span>
                      <span className="tabular-nums font-bold">{target.order.deliveryPhone}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2 border-b border-dashed border-black pb-2.5">
                  <div className="flex justify-between font-bold border-b border-black/30 pb-1">
                    <span>CANT / PRODUCTO</span>
                    <span>SUBTOTAL</span>
                  </div>
                  {target.order.items.map((item, idx) => (
                    <div key={`${item.menuItemId}-${idx}`} className="space-y-0.5">
                      <div className="flex justify-between gap-2 items-start">
                        <span className="font-bold">
                          {item.quantity}x {item.name}
                        </span>
                        <span className="tabular-nums shrink-0">
                          {formatCOP(item.price * item.quantity)}
                        </span>
                      </div>
                      {item.note && (
                        <p className="pl-3 italic text-[11px]">* {item.note}</p>
                      )}
                    </div>
                  ))}
                  {target.order.orderType === 'domicilio' && (target.order.deliveryFee ?? 0) > 0 && (
                    <div className="flex justify-between gap-2 pt-1 border-t border-black/20">
                      <span>Envío domicilio</span>
                      <span className="tabular-nums font-bold">
                        {formatCOP(target.order.deliveryFee ?? 0)}
                      </span>
                    </div>
                  )}
                </div>

                {target.order.notes && (
                  <div className="border-b border-dashed border-black pb-2.5">
                    <p className="font-bold">OBSERVACIONES:</p>
                    <p className="mt-0.5">{target.order.notes}</p>
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex justify-between items-baseline text-sm font-extrabold">
                    <span>TOTAL COP</span>
                    <span className="tabular-nums">{formatCOP(target.order.total)}</span>
                  </div>
                  {target.order.cashReceived && target.order.cashReceived > 0 && (
                    <>
                      <div className="flex justify-between text-[11px]">
                        <span>Efectivo recibido:</span>
                        <span className="tabular-nums">
                          {formatCOP(target.order.cashReceived)}
                        </span>
                      </div>
                      {(() => {
                        const cashPortion =
                          target.order.paymentMethod === 'mixto' && target.order.paymentSplit
                            ? target.order.paymentSplit.primaryMethod === 'efectivo'
                              ? target.order.paymentSplit.primaryAmount
                              : target.order.paymentSplit.secondaryMethod === 'efectivo'
                                ? target.order.paymentSplit.secondaryAmount
                                : 0
                            : target.order.total;
                        const change = target.order.cashReceived - cashPortion;
                        return change >= 0 ? (
                          <div className="flex justify-between text-[11px] font-bold">
                            <span>Devuelta:</span>
                            <span className="tabular-nums">{formatCOP(change)}</span>
                          </div>
                        ) : null;
                      })()}
                    </>
                  )}
                </div>

                <p className="text-center text-[10px] pt-2 border-t border-dashed border-black">
                  Gracias por su pedido
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-center border-b border-dashed border-black pb-2.5">
                  <p className="font-bold text-sm uppercase tracking-tight">
                    {target.summary.storeName}
                  </p>
                  <p className="font-bold text-base mt-1">CONSOLIDADO DE TURNO</p>
                  <p className="text-[11px] tabular-nums mt-0.5">
                    {formatOrderDateTime(target.summary.closedAt)}
                  </p>
                </div>

                <div className="space-y-1 border-b border-dashed border-black pb-2.5">
                  <div className="flex justify-between">
                    <span>Jornada:</span>
                    <span className="tabular-nums">{target.summary.serviceDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pedidos local/dom.:</span>
                    <span className="tabular-nums font-bold">{target.summary.totalOrders}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Facturas Rappi:</span>
                    <span className="tabular-nums font-bold">
                      {target.summary.rappiInvoicesCount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Último consecutivo:</span>
                    <span className="tabular-nums font-bold">
                      #{target.summary.lastOrderNumber}
                    </span>
                  </div>
                </div>

                {/* Payment breakdown */}
                <div className="space-y-1 border-b border-dashed border-black pb-2.5">
                  <p className="font-bold border-b border-black/30 pb-1">RECAUDO POR PAGO</p>
                  {target.summary.paymentBreakdown.map((entry) => (
                    <div key={entry.method} className="flex justify-between gap-2">
                      <span>
                        {entry.label} ({entry.orderCount})
                      </span>
                      <span className="tabular-nums font-bold">{formatCOP(entry.total)}</span>
                    </div>
                  ))}
                </div>

                {/* Product sales breakdown */}
                <div className="space-y-1.5 border-b border-dashed border-black pb-2.5">
                  <div className="flex justify-between font-bold border-b border-black/30 pb-1">
                    <span>PRODUCTOS / VENTAS</span>
                    <span>TOTAL</span>
                  </div>
                  {target.summary.productSales.length === 0 &&
                  target.summary.totalDeliveryFees === 0 &&
                  target.summary.rappiInvoices.length === 0 ? (
                    <p className="text-center italic">Sin ventas registradas</p>
                  ) : (
                    <>
                      {target.summary.productSales.map((row) => (
                        <div key={row.key} className="flex justify-between gap-2 items-start">
                          <span>
                            {row.quantitySold}x {row.name}
                          </span>
                          <span className="tabular-nums shrink-0 font-bold">
                            {formatCOP(row.revenue)}
                          </span>
                        </div>
                      ))}
                      {target.summary.totalDeliveryFees > 0 && (
                        <div className="flex justify-between gap-2 items-start">
                          <span>{target.summary.deliveryOrdersCount}x Envíos domicilio</span>
                          <span className="tabular-nums shrink-0 font-bold">
                            {formatCOP(target.summary.totalDeliveryFees)}
                          </span>
                        </div>
                      )}
                      {target.summary.rappiInvoices.map((inv) => (
                        <div key={inv.id} className="flex justify-between gap-2 items-start">
                          <span>Rappi: {inv.product}</span>
                          <span className="tabular-nums shrink-0 font-bold">
                            {formatCOP(inv.amount)}
                          </span>
                        </div>
                      ))}
                    </>
                  )}
                </div>

                <div className="flex justify-between items-baseline text-sm font-extrabold">
                  <span>GRAN TOTAL COP</span>
                  <span className="tabular-nums">
                    {formatCOP(target.summary.totalRevenue)}
                  </span>
                </div>

                <p className="text-center text-[10px] pt-2 border-t border-dashed border-black">
                  Fin de turno · Comanda Fácil
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-4 border-t border-neutral-200 flex flex-col gap-2.5">
          {!directPrinterConnected && (
            <button
              type="button"
              onClick={onOpenPrinterSettings}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-dashed border-neutral-300 bg-neutral-50 text-xs font-medium text-neutral-700 hover:bg-neutral-100 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Settings2 className="w-3.5 h-3.5 text-neutral-500" />
              <span>Conectar impresora térmica directa (sin ventana del navegador)</span>
            </button>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Cerrar
            </button>

            {directPrinterConnected ? (
              <>
                <button
                  type="button"
                  onClick={handleBrowserPrint}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white text-neutral-800 text-xs sm:text-sm font-semibold hover:bg-neutral-50 transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" />
                  <span>Navegador</span>
                </button>
                <button
                  type="button"
                  disabled={directPrinting}
                  onClick={() => void onDirectPrint(target)}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#C2410C] disabled:opacity-50 transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <PlugZap className="w-4 h-4" />
                  <span>{directPrinting ? 'Imprimiendo...' : 'Imprimir directo'}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleBrowserPrint}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#C2410C] transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir ahora</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
