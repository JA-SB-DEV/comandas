import { collection, limit, onSnapshot, query, Timestamp, where } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { db } from '../services/firebase';
import { handleFirestoreError, OperationType } from '../services/firestoreErrors';
import { DailyOrder, OrderLineItem, OrderStatus, OrderType } from '../types/pos';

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
            deliveryAddress: data.deliveryAddress ? String(data.deliveryAddress) : undefined,
            deliveryPhone: data.deliveryPhone ? String(data.deliveryPhone) : undefined,
            deliveryFee:
              typeof data.deliveryFee === 'number' ? Number(data.deliveryFee) : undefined,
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
