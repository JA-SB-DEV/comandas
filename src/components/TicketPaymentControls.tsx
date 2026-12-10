import { ArrowLeftRight, Banknote, Bike, CreditCard, Split } from 'lucide-react';
import {
  BasePaymentMethod,
  OrderType,
  PaymentMethod,
  PaymentSplit,
  SCHEMA_LIMITS,
} from '../types/pos';
import {
  BASE_PAYMENT_METHODS,
  COLOMBIAN_QUICK_BILLS,
  formatCOP,
  ORDER_TYPE_LABEL,
  parseCOPInput,
  PAYMENT_METHOD_LABEL,
} from '../utils/formatters';

interface TicketPaymentControlsProps {
  orderType: OrderType;
  onChangeOrderType: (value: OrderType) => void;
  customerOrTable: string;
  onChangeCustomerOrTable: (value: string) => void;
  deliveryAddress: string;
  onChangeDeliveryAddress: (value: string) => void;
  deliveryPhone: string;
  onChangeDeliveryPhone: (value: string) => void;
  deliveryFee: number;
  onChangeDeliveryFee: (value: number) => void;
  paymentMethod: PaymentMethod;
  onChangePaymentMethod: (value: PaymentMethod) => void;
  splitPrimaryMethod: BasePaymentMethod;
  onChangeSplitPrimaryMethod: (value: BasePaymentMethod) => void;
  splitSecondaryMethod: BasePaymentMethod;
  onChangeSplitSecondaryMethod: (value: BasePaymentMethod) => void;
  splitPrimaryAmount: number;
  onChangeSplitPrimaryAmount: (value: number) => void;
  paymentSplit?: PaymentSplit;
  total: number;
  cashDue: number;
  cashReceived: number;
  onChangeCashReceived: (value: number) => void;
}

export function TicketPaymentControls({
  orderType,
  onChangeOrderType,
  customerOrTable,
  onChangeCustomerOrTable,
  deliveryAddress,
  onChangeDeliveryAddress,
  deliveryPhone,
  onChangeDeliveryPhone,
  deliveryFee,
  onChangeDeliveryFee,
  paymentMethod,
  onChangePaymentMethod,
  splitPrimaryMethod,
  onChangeSplitPrimaryMethod,
  splitSecondaryMethod,
  onChangeSplitSecondaryMethod,
  splitPrimaryAmount,
  onChangeSplitPrimaryAmount,
  paymentSplit,
  total,
  cashDue,
  cashReceived,
  onChangeCashReceived,
}: TicketPaymentControlsProps) {
  const showCashCalculator = cashDue > 0;
  const changeAmount = cashReceived - cashDue;

  return (
    <div className="px-5 py-3.5 border-b border-neutral-200 space-y-3">
      {/* Order type selector: En local / Para llevar / Domicilio */}
      <div
        className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-xl"
        role="group"
        aria-label="Modalidad del pedido"
      >
        {(['local', 'llevar', 'domicilio'] as OrderType[]).map((type) => {
          const active = orderType === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() => onChangeOrderType(type)}
              className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1 ${
                active
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {type === 'domicilio' && <Bike className="w-3.5 h-3.5 shrink-0" />}
              <span>{ORDER_TYPE_LABEL[type]}</span>
            </button>
          );
        })}
      </div>

      {/* Customer / Table */}
      <div>
        <label htmlFor="customer-or-table" className="sr-only">
          Mesa o nombre del cliente
        </label>
        <input
          id="customer-or-table"
          type="text"
          maxLength={SCHEMA_LIMITS.CUSTOMER_MAX}
          value={customerOrTable}
          onChange={(e) => onChangeCustomerOrTable(e.target.value)}
          placeholder={
            orderType === 'local'
              ? 'Mesa o cliente (ej. Mesa 4, Ana)'
              : orderType === 'domicilio'
                ? 'Nombre del cliente para domicilio'
                : 'Nombre del cliente (ej. Carlos)'
          }
          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50/70 text-sm text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
        />
      </div>

      {/* Delivery Fields */}
      {orderType === 'domicilio' && (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3 space-y-2.5">
          <input
            type="text"
            maxLength={SCHEMA_LIMITS.DELIVERY_ADDRESS_MAX}
            value={deliveryAddress}
            onChange={(e) => onChangeDeliveryAddress(e.target.value)}
            placeholder="Dirección de entrega (ej. Cra 9 #14-20)"
            aria-label="Dirección de entrega"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#EA580C]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="tel"
              maxLength={SCHEMA_LIMITS.DELIVERY_PHONE_MAX}
              value={deliveryPhone}
              onChange={(e) => onChangeDeliveryPhone(e.target.value)}
              placeholder="Teléfono / WhatsApp"
              aria-label="Teléfono de entrega"
              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#EA580C]"
            />
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={deliveryFee > 0 ? String(deliveryFee) : ''}
                onChange={(e) =>
                  onChangeDeliveryFee(
                    Math.min(SCHEMA_LIMITS.DELIVERY_FEE_MAX, parseCOPInput(e.target.value))
                  )
                }
                placeholder="Envío COP (ej. 5000)"
                aria-label="Costo de envío en COP"
                className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-neutral-200 bg-white font-mono tabular-nums text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>
          {deliveryFee > 0 && (
            <p className="text-[11px] text-neutral-600 font-mono tabular-nums">
              Costo de envío sumado al total: {formatCOP(deliveryFee)}
            </p>
          )}
        </div>
      )}

      {/* Payment method selector: Efectivo / Transferencia / Tarjeta / Mixto */}
      <div
        className="grid grid-cols-4 gap-1 p-1 bg-neutral-100 rounded-xl"
        role="group"
        aria-label="Método de pago"
      >
        {(
          [
            { id: 'efectivo', icon: Banknote },
            { id: 'transferencia', icon: ArrowLeftRight },
            { id: 'tarjeta', icon: CreditCard },
            { id: 'mixto', icon: Split },
          ] as const
        ).map(({ id, icon: Icon }) => {
          const active = paymentMethod === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangePaymentMethod(id)}
              className={`min-h-[38px] px-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1 ${
                active
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
              <span>{PAYMENT_METHOD_LABEL[id]}</span>
            </button>
          );
        })}
      </div>

      {/* Mixed / Split payment panel */}
      {paymentMethod === 'mixto' && (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3 space-y-2">
          <p className="text-[11px] font-semibold text-neutral-700">
            Dividir pago ({formatCOP(total)})
          </p>
          <div className="grid grid-cols-12 gap-2 items-center">
            <select
              aria-label="Primer medio de pago"
              value={splitPrimaryMethod}
              onChange={(e) => onChangeSplitPrimaryMethod(e.target.value as BasePaymentMethod)}
              className="col-span-6 min-h-[36px] px-2.5 py-1 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-neutral-800 focus:outline-none focus:border-[#EA580C]"
            >
              {BASE_PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {PAYMENT_METHOD_LABEL[m]}
                </option>
              ))}
            </select>
            <input
              type="text"
              inputMode="numeric"
              aria-label="Monto primer medio COP"
              value={splitPrimaryAmount > 0 ? String(splitPrimaryAmount) : ''}
              onChange={(e) =>
                onChangeSplitPrimaryAmount(Math.min(total, parseCOPInput(e.target.value)))
              }
              placeholder="Valor COP"
              className="col-span-6 min-h-[36px] px-2.5 py-1 rounded-lg border border-neutral-200 bg-white font-mono tabular-nums text-xs text-neutral-900 focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="grid grid-cols-12 gap-2 items-center">
            <select
              aria-label="Segundo medio de pago"
              value={splitSecondaryMethod}
              onChange={(e) => onChangeSplitSecondaryMethod(e.target.value as BasePaymentMethod)}
              className="col-span-6 min-h-[36px] px-2.5 py-1 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-neutral-800 focus:outline-none focus:border-[#EA580C]"
            >
              {BASE_PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {PAYMENT_METHOD_LABEL[m]}
                </option>
              ))}
            </select>
            <div className="col-span-6 min-h-[36px] px-2.5 py-1 rounded-lg border border-neutral-200 bg-neutral-100/80 font-mono tabular-nums text-xs font-semibold text-neutral-700 flex items-center justify-between">
              <span className="text-[10px] text-neutral-500">Resto</span>
              <span>{formatCOP(paymentSplit?.secondaryAmount ?? 0)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Cash change calculator (Efectivo or Cash part of Mixto) */}
      {showCashCalculator && (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-neutral-700">
              Cambio en efectivo {paymentMethod === 'mixto' ? `(${formatCOP(cashDue)})` : ''}
            </span>
            {cashReceived > 0 && (
              <button
                type="button"
                onClick={() => onChangeCashReceived(0)}
                className="text-[11px] text-neutral-500 hover:text-neutral-900 cursor-pointer"
              >
                Borrar
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => onChangeCashReceived(cashDue)}
              className="min-h-[34px] px-1.5 py-1 rounded-lg border border-neutral-200 bg-white text-[11px] font-semibold text-neutral-800 hover:border-neutral-400 cursor-pointer whitespace-nowrap"
            >
              Exacto
            </button>
            {COLOMBIAN_QUICK_BILLS.map((bill) => (
              <button
                key={bill}
                type="button"
                onClick={() => onChangeCashReceived(bill)}
                className={`min-h-[34px] px-1 py-1 rounded-lg border font-mono tabular-nums text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  cashReceived === bill
                    ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                    : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400'
                }`}
              >
                ${bill / 1000}k
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              aria-label="Monto recibido en efectivo COP"
              value={cashReceived > 0 ? String(cashReceived) : ''}
              onChange={(e) => onChangeCashReceived(parseCOPInput(e.target.value))}
              placeholder="Con cuánto paga (COP)"
              className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-neutral-200 bg-white font-mono tabular-nums text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#EA580C]"
            />
            {cashReceived > 0 && (
              <div
                className={`shrink-0 text-right font-mono tabular-nums text-xs font-bold ${
                  changeAmount >= 0 ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {changeAmount >= 0 ? (
                  <>
                    <span className="block text-[10px] font-sans font-medium text-neutral-500">
                      Devuelta
                    </span>
                    {formatCOP(changeAmount)}
                  </>
                ) : (
                  <>
                    <span className="block text-[10px] font-sans font-medium text-red-500">
                      Faltan
                    </span>
                    {formatCOP(Math.abs(changeAmount))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
