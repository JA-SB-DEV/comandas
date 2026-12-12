import { Bike } from 'lucide-react';
import { OrderType, SCHEMA_LIMITS } from '../types/pos';
import { formatCOP, ORDER_TYPE_LABEL, parseCOPInput } from '../utils/formatters';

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
}: TicketPaymentControlsProps) {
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
    </div>
  );
}
