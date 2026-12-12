import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DailyOrder,
  DEFAULT_STORE_NAME,
  OrderLineItem,
  OrderStatus,
  OrderType,
  SCHEMA_LIMITS,
} from '../types/pos';
import { getTodayServiceDate, NEXT_ORDER_STATUS, sanitizeText } from '../utils/formatters';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';

const ORDERS_COLLECTION = 'dailyOrders';
const RAPPI_COLLECTION = 'dailyRappiOrders';
const COUNTERS_COLLECTION = 'serviceCounters';

export interface CreateOrderInput {
  ownerId: string;
  storeName: string;
  customerOrTable: string;
  orderType: OrderType;
  deliveryAddress?: string;
  deliveryPhone?: string;
  deliveryFee?: number;
  items: OrderLineItem[];
  notes: string;
}

function sanitizeLineItems(items: OrderLineItem[]): OrderLineItem[] {
  return items.slice(0, SCHEMA_LIMITS.ORDER_ITEMS_MAX).map((item) => ({
    menuItemId: item.menuItemId.slice(0, SCHEMA_LIMITS.ID_MAX),
    name: sanitizeText(item.name, SCHEMA_LIMITS.MENU_NAME_MAX) || 'Producto',
    price: Math.min(SCHEMA_LIMITS.PRICE_MAX, Math.max(0, Math.round(item.price))),
    quantity: Math.min(SCHEMA_LIMITS.ITEM_QTY_MAX, Math.max(1, Math.round(item.quantity))),
    note: sanitizeText(item.note || '', SCHEMA_LIMITS.ITEM_NOTE_MAX),
  }));
}

export async function createDailyOrderAtomic(input: CreateOrderInput): Promise<DailyOrder> {
  const cleanItems = sanitizeLineItems(input.items);
  if (cleanItems.length === 0) {
    throw new Error('Agrega al menos un producto para enviar el pedido.');
  }

  const isDelivery = input.orderType === 'domicilio';
  const deliveryFee = isDelivery
    ? Math.min(
        SCHEMA_LIMITS.DELIVERY_FEE_MAX,
        Math.max(0, Math.round(Number(input.deliveryFee) || 0))
      )
    : 0;
  const deliveryAddress = isDelivery
    ? sanitizeText(input.deliveryAddress || '', SCHEMA_LIMITS.DELIVERY_ADDRESS_MAX)
    : '';
  const deliveryPhone = isDelivery
    ? sanitizeText(input.deliveryPhone || '', SCHEMA_LIMITS.DELIVERY_PHONE_MAX)
    : '';

  const customerOrTable =
    sanitizeText(input.customerOrTable, SCHEMA_LIMITS.CUSTOMER_MAX) ||
    (isDelivery ? 'Domicilio' : input.orderType === 'llevar' ? 'Para llevar' : 'Mostrador');
  const notes = sanitizeText(input.notes, SCHEMA_LIMITS.ORDER_NOTES_MAX);
  const storeName =
    sanitizeText(input.storeName, SCHEMA_LIMITS.STORE_NAME_MAX) || DEFAULT_STORE_NAME;
  const serviceDate = getTodayServiceDate();
  const itemsSubtotal = cleanItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const total = Math.min(SCHEMA_LIMITS.ORDER_TOTAL_MAX, itemsSubtotal + deliveryFee);

  const counterRef = doc(db, COUNTERS_COLLECTION, input.ownerId);
  const orderRef = doc(collection(db, ORDERS_COLLECTION));

  try {
    const orderNumber = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextOrderNumber = 1;

      if (!counterSnap.exists()) {
        transaction.set(counterRef, {
          ownerId: input.ownerId,
          storeName,
          currentOrderNumber: 1,
          serviceDate,
          updatedAt: serverTimestamp(),
        });
      } else {
        const currentNum = Number(counterSnap.data().currentOrderNumber ?? 0);
        nextOrderNumber = Number.isInteger(currentNum) && currentNum >= 0 ? currentNum + 1 : 1;
        transaction.update(counterRef, {
          currentOrderNumber: nextOrderNumber,
          serviceDate,
          updatedAt: serverTimestamp(),
        });
      }

      const payload: Record<string, unknown> = {
        ownerId: input.ownerId,
        orderNumber: nextOrderNumber,
        customerOrTable,
        orderType: input.orderType,
        status: 'pendiente',
        items: cleanItems,
        notes,
        total,
        serviceDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (isDelivery) {
        if (deliveryAddress) payload.deliveryAddress = deliveryAddress;
        if (deliveryPhone) payload.deliveryPhone = deliveryPhone;
        payload.deliveryFee = deliveryFee;
      }

      transaction.set(orderRef, payload);

      return nextOrderNumber;
    });

    const now = new Date();
    return {
      id: orderRef.id,
      ownerId: input.ownerId,
      orderNumber,
      customerOrTable,
      orderType: input.orderType,
      deliveryAddress: deliveryAddress || undefined,
      deliveryPhone: deliveryPhone || undefined,
      deliveryFee: isDelivery ? deliveryFee : undefined,
      status: 'pendiente',
      items: cleanItems,
      notes,
      total,
      serviceDate,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${ORDERS_COLLECTION}/${orderRef.id}`);
  }
}

export async function advanceOrderStatus(
  orderId: string,
  currentStatus: OrderStatus
): Promise<OrderStatus | null> {
  const nextStatus = NEXT_ORDER_STATUS[currentStatus];
  if (!nextStatus) return null;

  const orderRef = doc(db, ORDERS_COLLECTION, orderId);
  try {
    await updateDoc(orderRef, {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    return nextStatus;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COLLECTION}/${orderId}`);
  }
}

export async function deleteDailyOrder(orderId: string): Promise<void> {
  const orderRef = doc(db, ORDERS_COLLECTION, orderId);
  try {
    await deleteDoc(orderRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ORDERS_COLLECTION}/${orderId}`);
  }
}

export async function updateStoreName(ownerId: string, storeName: string): Promise<void> {
  const cleanName = sanitizeText(storeName, SCHEMA_LIMITS.STORE_NAME_MAX) || DEFAULT_STORE_NAME;
  const counterRef = doc(db, COUNTERS_COLLECTION, ownerId);

  try {
    const snap = await getDoc(counterRef);
    if (!snap.exists()) {
      await setDoc(counterRef, {
        ownerId,
        storeName: cleanName,
        currentOrderNumber: 0,
        serviceDate: getTodayServiceDate(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(counterRef, {
        storeName: cleanName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COUNTERS_COLLECTION}/${ownerId}`);
  }
}

export async function closeDailyService(
  ownerId: string,
  storeName: string
): Promise<{ deletedOrders: number; deletedRappi: number }> {
  const ordersQuery = query(collection(db, ORDERS_COLLECTION), where('ownerId', '==', ownerId));
  const rappiQuery = query(collection(db, RAPPI_COLLECTION), where('ownerId', '==', ownerId));
  const counterRef = doc(db, COUNTERS_COLLECTION, ownerId);
  const serviceDate = getTodayServiceDate();
  const cleanName = sanitizeText(storeName, SCHEMA_LIMITS.STORE_NAME_MAX) || DEFAULT_STORE_NAME;

  try {
    const [ordersSnap, rappiSnap, counterSnap] = await Promise.all([
      getDocs(ordersQuery),
      getDocs(rappiQuery),
      getDoc(counterRef),
    ]);

    const allDocRefs = [
      ...ordersSnap.docs.map((d) => d.ref),
      ...rappiSnap.docs.map((d) => d.ref),
    ];

    const CHUNK_SIZE = 450;
    for (let i = 0; i < allDocRefs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      const chunk = allDocRefs.slice(i, i + CHUNK_SIZE);
      for (const ref of chunk) {
        batch.delete(ref);
      }
      await batch.commit();
    }

    if (!counterSnap.exists()) {
      await setDoc(counterRef, {
        ownerId,
        storeName: cleanName,
        currentOrderNumber: 0,
        serviceDate,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(counterRef, {
        currentOrderNumber: 0,
        serviceDate,
        updatedAt: serverTimestamp(),
      });
    }

    return {
      deletedOrders: ordersSnap.size,
      deletedRappi: rappiSnap.size,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ORDERS_COLLECTION} (closeDailyService)`);
  }
}
