import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { RappiInvoice, SCHEMA_LIMITS } from '../types/pos';
import { formatCOP, parseCOPInput } from '../utils/formatters';

interface RappiClosureSectionProps {
  invoices: RappiInvoice[];
  totalRappiRevenue: number;
  onAddInvoice: (product: string, amount: number) => Promise<void>;
  onDeleteInvoice: (invoiceId: string) => Promise<void>;
}

export function RappiClosureSection({
  invoices,
  totalRappiRevenue,
  onAddInvoice,
  onDeleteInvoice,
}: RappiClosureSectionProps) {
  const [product, setProduct] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const parsedAmount = parseCOPInput(amountInput);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!product.trim()) {
      setFormError('Escribe el producto o referencia de la factura Rappi.');
      return;
    }
    if (parsedAmount <= 0) {
      setFormError('Ingresa un valor mayor a $ 0.');
      return;
    }

    setFormError(null);
    setAdding(true);
    try {
      await onAddInvoice(product.trim(), parsedAmount);
      setProduct('');
      setAmountInput('');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteInvoice(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 space-y-3.5">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-amber-950">
            Recuerda ingresar los pedidos por Rappi
          </h3>
          <p className="text-xs text-amber-900/90 mt-0.5">
            Ingresa una por una las facturas de Rappi del día (producto y valor en COP) antes de
            cerrar servicio para incluirlas en el consolidado y el gran total.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="sm:col-span-6">
          <label htmlFor="rappi-product" className="sr-only">
            Producto factura Rappi
          </label>
          <input
            id="rappi-product"
            type="text"
            maxLength={SCHEMA_LIMITS.RAPPI_PRODUCT_MAX}
            value={product}
            onChange={(e) => setProduct(e.target.value)}
            placeholder="Producto (ej. 2 Hamburguesas - Fact. #1)"
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs sm:text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
          />
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="rappi-amount" className="sr-only">
            Valor factura Rappi en COP
          </label>
          <input
            id="rappi-amount"
            type="text"
            inputMode="numeric"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value.replace(/[^\d.]/g, ''))}
            placeholder="Valor COP"
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-amber-300 bg-white font-mono tabular-nums text-xs sm:text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
          />
        </div>

        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={adding}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#EA580C] text-white text-xs sm:text-sm font-semibold hover:bg-[#C2410C] disabled:opacity-50 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{adding ? 'Guardando...' : 'Agregar'}</span>
          </button>
        </div>
      </form>

      {formError && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {formError}
        </p>
      )}

      {invoices.length > 0 && (
        <div className="bg-white border border-amber-200 rounded-xl divide-y divide-neutral-100">
          {invoices.map((inv, idx) => (
            <div
              key={inv.id}
              className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm"
            >
              <div className="min-w-0 flex-1">
                <span className="font-mono tabular-nums text-xs text-neutral-400 mr-2">
                  #{invoices.length - idx}
                </span>
                <span className="font-medium text-neutral-900">{inv.product}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono tabular-nums font-semibold text-neutral-900">
                  {formatCOP(inv.amount)}
                </span>
                <button
                  type="button"
                  disabled={deletingId === inv.id}
                  onClick={() => void handleDelete(inv.id)}
                  aria-label={`Eliminar factura Rappi ${inv.product}`}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          <div className="px-3.5 py-2 bg-neutral-50/70 flex items-center justify-between text-xs font-bold text-neutral-800 rounded-b-xl">
            <span>Subtotal Rappi ({invoices.length})</span>
            <span className="font-mono tabular-nums">{formatCOP(totalRappiRevenue)}</span>
          </div>
        </div>
      )}
    </section>
  );
}
