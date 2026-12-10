import { AlertTriangle, Download, Printer, X } from 'lucide-react';
import { DailySummaryReport } from '../types/pos';
import { formatCOP } from '../utils/formatters';
import { RappiClosureSection } from './RappiClosureSection';

interface CloseServiceModalProps {
  open: boolean;
  summary: DailySummaryReport;
  closing: boolean;
  onClose: () => void;
  onAddRappiInvoice: (product: string, amount: number) => Promise<void>;
  onDeleteRappiInvoice: (invoiceId: string) => Promise<void>;
  onPrintSummary: (summary: DailySummaryReport) => void;
  onDownloadCSV: (summary: DailySummaryReport) => void;
  onConfirmCloseService: () => Promise<void>;
}

export function CloseServiceModal({
  open,
  summary,
  closing,
  onClose,
  onAddRappiInvoice,
  onDeleteRappiInvoice,
  onPrintSummary,
  onDownloadCSV,
  onConfirmCloseService,
}: CloseServiceModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="close-service-title"
        className="w-full max-w-2xl bg-white border border-neutral-200 rounded-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 id="close-service-title" className="text-lg font-bold text-neutral-900">
              Consolidado del turno y cierre de servicio
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              <span>{summary.storeName}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono tabular-nums">{summary.serviceDate}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar diálogo"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Report Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Mandatory Pre-Closure Rappi Alert & Invoice Form */}
          <RappiClosureSection
            invoices={summary.rappiInvoices}
            totalRappiRevenue={summary.totalRappiRevenue}
            onAddInvoice={onAddRappiInvoice}
            onDeleteInvoice={onDeleteRappiInvoice}
          />

          {/* Top Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-neutral-200 border border-neutral-200 rounded-xl bg-neutral-50/70">
            <div className="p-3.5">
              <p className="text-xs text-neutral-500">Pedidos local/dom.</p>
              <p className="font-mono tabular-nums text-xl font-bold text-neutral-900 mt-1">
                {summary.totalOrders}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-xs text-neutral-500">Facturas Rappi</p>
              <p className="font-mono tabular-nums text-xl font-bold text-neutral-900 mt-1">
                {summary.rappiInvoicesCount}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-xs text-neutral-500">Consecutivo</p>
              <p className="font-mono tabular-nums text-lg font-bold text-neutral-900 mt-1">
                #{summary.lastOrderNumber} → #1
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-xs text-neutral-500">Gran total COP</p>
              <p className="font-mono tabular-nums text-lg font-bold text-[#EA580C] mt-1">
                {formatCOP(summary.totalRevenue)}
              </p>
            </div>
          </div>

          {/* Payment Method Breakdown (Efectivo, Transferencia, Tarjeta, Rappi) */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-neutral-900">
              Recaudo por medio de pago
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {summary.paymentBreakdown.map((entry) => (
                <div
                  key={entry.method}
                  className="border border-neutral-200 rounded-xl p-3.5 bg-white"
                >
                  <p className="text-xs font-semibold text-neutral-800">{entry.label}</p>
                  <p className="font-mono tabular-nums text-base font-bold text-neutral-900 mt-1">
                    {formatCOP(entry.total)}
                  </p>
                  <p className="text-[11px] text-neutral-500 font-mono tabular-nums mt-0.5">
                    {entry.orderCount} {entry.orderCount === 1 ? 'mov.' : 'movs.'}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Product Sales Breakdown */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-neutral-900">
              Detalle de ventas del día
            </h3>
            {summary.productSales.length === 0 &&
            summary.totalDeliveryFees === 0 &&
            summary.rappiInvoices.length === 0 ? (
              <div className="border border-neutral-200 rounded-xl p-5 text-center text-xs text-neutral-500">
                No se registraron ventas en este turno.
              </div>
            ) : (
              <div className="border border-neutral-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-neutral-50 border-b border-neutral-200 text-xs font-semibold text-neutral-500">
                      <th className="py-2.5 px-4">Concepto / Producto</th>
                      <th className="py-2.5 px-4 text-right">Cant.</th>
                      <th className="py-2.5 px-4 text-right">Total COP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {summary.productSales.map((row) => (
                      <tr key={row.key}>
                        <td className="py-2.5 px-4 text-neutral-900 font-medium">
                          {row.name}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-neutral-700">
                          {row.quantitySold}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-neutral-900">
                          {formatCOP(row.revenue)}
                        </td>
                      </tr>
                    ))}

                    {summary.totalDeliveryFees > 0 && (
                      <tr className="bg-neutral-50/40">
                        <td className="py-2.5 px-4 text-neutral-800 font-medium">
                          Envíos a domicilio
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-neutral-700">
                          {summary.deliveryOrdersCount}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-neutral-900">
                          {formatCOP(summary.totalDeliveryFees)}
                        </td>
                      </tr>
                    )}

                    {summary.rappiInvoices.map((inv) => (
                      <tr key={inv.id} className="bg-amber-50/30">
                        <td className="py-2.5 px-4 text-neutral-900 font-medium">
                          Rappi · {inv.product}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-neutral-700">
                          1
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-neutral-900">
                          {formatCOP(inv.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-neutral-50 border-t border-neutral-200 font-bold text-neutral-900">
                      <td className="py-3 px-4">Gran total del turno</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {summary.totalUnitsSold + summary.rappiInvoicesCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#EA580C]">
                        {formatCOP(summary.totalRevenue)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>

          {summary.pendingOrders > 0 && (
            <div className="flex items-start gap-3 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p>
                Aún tienes{' '}
                <span className="font-semibold">
                  {summary.pendingOrders}{' '}
                  {summary.pendingOrders === 1 ? 'pedido activo' : 'pedidos activos'}
                </span>{' '}
                sin marcar como entregado. Al cerrar servicio también se eliminarán.
              </p>
            </div>
          )}

          {/* Export / Print Backup Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onPrintSummary(summary)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-xs sm:text-sm font-semibold hover:bg-neutral-50 transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Imprimir consolidado</span>
            </button>

            <button
              type="button"
              onClick={() => onDownloadCSV(summary)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-xs sm:text-sm font-semibold hover:bg-neutral-50 transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Descargar CSV (Excel)</span>
            </button>
          </div>

          <p className="text-xs text-neutral-500 leading-relaxed">
            Al confirmar el cierre, se borrarán todos los pedidos del día y las facturas Rappi
            registradas en Firebase, reiniciando el consecutivo en <strong>#1</strong>. Tu menú
            permanente y el nombre del local seguirán intactos.
          </p>
        </div>

        {/* Fixed Footer */}
        <div className="px-6 py-4 border-t border-neutral-200 bg-neutral-50/70 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 shrink-0">
          <button
            type="button"
            disabled={closing}
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
          >
            Seguir en turno
          </button>
          <button
            type="button"
            disabled={closing}
            onClick={onConfirmCloseService}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {closing ? 'Cerrando servicio...' : 'Cerrar servicio y borrar pedidos'}
          </button>
        </div>
      </div>
    </div>
  );
}
