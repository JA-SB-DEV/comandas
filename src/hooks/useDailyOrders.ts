import { collection, limit, onSnapshot, query, Timestamp, where } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { db } from '../services/firebase';
import { handleFirestoreError, OperationType } from '../services/firestoreErrors';
import {
  BasePaymentMethod,
  DailyOrder,
  OrderLineItem,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentSplit,
} from '../types/pos';
import { BASE_PAYMENT_METHODS, PAYMENT_METHODS } from '../utils/formatters';

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  return null;
}

function parseLineItems(raw: unknown): OrderLineItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => ({
    menuItemId: String(item?.menuItemId ?? ''),
    name: String(item?.name ?? ''),
    price: Number(item?.price ?? 0),
    quantity: Number(item?.quantity ?? 1),
    note: String(item?.note ?? ''),
  }));
}

function parsePaymentSplit(raw: unknown): PaymentSplit | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const primaryMethod = obj.primaryMethod as BasePaymentMethod;
  const secondaryMethod = obj.secondaryMethod as BasePaymentMethod;
  if (
    !BASE_PAYMENT_METHODS.includes(primaryMethod) ||
    !BASE_PAYMENT_METHODS.includes(secondaryMethod)
  ) {
    return undefined;
  }
  return {
    primaryMethod,
    primaryAmount: Number(obj.primaryAmount ?? 0),
    secondaryMethod,
    secondaryAmount: Number(obj.secondaryAmount ?? 0),
  };
}

export function useDailyOrders(authReady: boolean, uid: string | null) {
  const [orders, setOrders] = useState<DailyOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const path = 'dailyOrders';
    const ordersQuery = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(200)
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const loaded: DailyOrder[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const rawOrderType = String(data.orderType ?? 'local');
          const orderType: OrderType =
            rawOrderType === 'domicilio'
              ? 'domicilio'
              : rawOrderType === 'llevar'
                ? 'llevar'
                : 'local';
          return {
            id: docSnap.id,
            ownerId: String(data.ownerId ?? ''),
            orderNumber: Number(data.orderNumber ?? 0),
            customerOrTable: String(data.customerOrTable ?? ''),
            orderType,
            paymentMethod: (PAYMENT_METHODS.includes(data.paymentMethod)
              ? data.paymentMethod
              : 'efectivo') as PaymentMethod,
            paymentSplit: parsePaymentSplit(data.paymentSplit),
            deliveryAddress: data.deliveryAddress ? String(data.deliveryAddress) : undefined,
            deliveryPhone: data.deliveryPhone ? String(data.deliveryPhone) : undefined,
            deliveryFee:
              typeof data.deliveryFee === 'number' ? Number(data.deliveryFee) : undefined,
            cashReceived:
              typeof data.cashReceived === 'number' ? Number(data.cashReceived) : undefined,
            status: (['pendiente', 'preparando', 'listo', 'entregado'].includes(data.status)
              ? data.status
              : 'pendiente') as OrderStatus,
            items: parseLineItems(data.items),
            notes: String(data.notes ?? ''),
            total: Number(data.total ?? 0),
            serviceDate: String(data.serviceDate ?? ''),
            createdAt: toDate(data.createdAt),
            updatedAt: toDate(data.updatedAt),
          };
        });

        loaded.sort((a, b) => b.orderNumber - a.orderNumber);
        setOrders(loaded);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch (structuredErr) {
          setError(
            structuredErr instanceof Error
              ? structuredErr.message
              : 'Error cargando los pedidos del día.'
          );
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  const stats = useMemo(() => {
    let pending = 0;
    let preparing = 0;
    let ready = 0;
    let delivered = 0;
    let totalRevenue = 0;

    for (const order of orders) {
      totalRevenue += order.total;
      if (order.status === 'pendiente') pending += 1;
      else if (order.status === 'preparando') preparing += 1;
      else if (order.status === 'listo') ready += 1;
      else if (order.status === 'entregado') delivered += 1;
    }

    return {
      totalCount: orders.length,
      activeKitchenCount: pending + preparing,
      pending,
      preparing,
      ready,
      delivered,
      totalRevenue,
    };
  }, [orders]);

  return { orders, stats, loading, error };
}
