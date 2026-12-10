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
  PaymentMethod,
  SCHEMA_LIMITS,
} from '../types/pos';
import {
  getTodayServiceDate,
  NEXT_ORDER_STATUS,
  PAYMENT_METHODS,
  sanitizeText,
} from '../utils/formatters';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';

const ORDERS_COLLECTION = 'dailyOrders';
const COUNTERS_COLLECTION = 'serviceCounters';

export interface CreateOrderInput {
  ownerId: string;
  storeName: string;
  customerOrTable: string;
  orderType: OrderType;
  paymentMethod: PaymentMethod;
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

  const customerOrTable =
    sanitizeText(input.customerOrTable, SCHEMA_LIMITS.CUSTOMER_MAX) ||
    (input.orderType === 'llevar' ? 'Para llevar' : 'Mostrador');
  const notes = sanitizeText(input.notes, SCHEMA_LIMITS.ORDER_NOTES_MAX);
  const storeName =
    sanitizeText(input.storeName, SCHEMA_LIMITS.STORE_NAME_MAX) || DEFAULT_STORE_NAME;
  const serviceDate = getTodayServiceDate();
  const total = Math.min(
    SCHEMA_LIMITS.ORDER_TOTAL_MAX,
    cleanItems.reduce((acc, item) => acc + item.price * item.quantity, 0)
  );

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

      const safePaymentMethod: PaymentMethod = PAYMENT_METHODS.includes(input.paymentMethod)
        ? input.paymentMethod
        : 'efectivo';

      transaction.set(orderRef, {
        ownerId: input.ownerId,
        orderNumber: nextOrderNumber,
        customerOrTable,
        orderType: input.orderType,
        paymentMethod: safePaymentMethod,
        status: 'pendiente',
        items: cleanItems,
        notes,
        total,
        serviceDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return nextOrderNumber;
    });

    const now = new Date();
    const safePaymentMethod: PaymentMethod = PAYMENT_METHODS.includes(input.paymentMethod)
      ? input.paymentMethod
      : 'efectivo';
    return {
      id: orderRef.id,
      ownerId: input.ownerId,
      orderNumber,
      customerOrTable,
      orderType: input.orderType,
      paymentMethod: safePaymentMethod,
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

export async function updateOrderPaymentMethod(
  orderId: string,
  paymentMethod: PaymentMethod
): Promise<void> {
  const safeMethod: PaymentMethod = PAYMENT_METHODS.includes(paymentMethod)
    ? paymentMethod
    : 'efectivo';
  const orderRef = doc(db, ORDERS_COLLECTION, orderId);
  try {
    await updateDoc(orderRef, {
      paymentMethod: safeMethod,
      updatedAt: serverTimestamp(),
    });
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

export async function updateStoreName(ownerId: string, rawStoreName: string): Promise<string> {
  const storeName = sanitizeText(rawStoreName, SCHEMA_LIMITS.STORE_NAME_MAX);
  if (!storeName) {
    throw new Error('El nombre del local no puede estar vacío.');
  }

  const counterRef = doc(db, COUNTERS_COLLECTION, ownerId);
  try {
    const snap = await getDoc(counterRef);
    if (!snap.exists()) {
      await setDoc(counterRef, {
        ownerId,
        storeName,
        currentOrderNumber: 0,
        serviceDate: getTodayServiceDate(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(counterRef, {
        storeName,
        updatedAt: serverTimestamp(),
      });
    }
    return storeName;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COUNTERS_COLLECTION}/${ownerId}`);
  }
}

/**
 * Deletes every daily order for the store in safe batches (max 450 ops/batch)
 * and resets the daily consecutive counter back to 0 so next shift begins at #1.
 * Permanent menuItems are never touched.
 */
export async function closeDailyService(
  ownerId: string,
  storeName: string
): Promise<{ deletedCount: number }> {
  const ordersQuery = query(collection(db, ORDERS_COLLECTION), where('ownerId', '==', ownerId));
  let snapshot;
  try {
    snapshot = await getDocs(ordersQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ORDERS_COLLECTION);
  }

  const docs = snapshot.docs;
  const BATCH_LIMIT = 450;

  try {
    for (let i = 0; i < docs.length; i += BATCH_LIMIT) {
      const batch = writeBatch(db);
      const chunk = docs.slice(i, i + BATCH_LIMIT);
      for (const orderDoc of chunk) {
        batch.delete(orderDoc.ref);
      }
      await batch.commit();
    }

    const counterRef = doc(db, COUNTERS_COLLECTION, ownerId);
    const counterSnap = await getDoc(counterRef);
    const serviceDate = getTodayServiceDate();

    if (!counterSnap.exists()) {
      await setDoc(counterRef, {
        ownerId,
        storeName: sanitizeText(storeName, SCHEMA_LIMITS.STORE_NAME_MAX) || DEFAULT_STORE_NAME,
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

    return { deletedCount: docs.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ORDERS_COLLECTION} (closeDailyService)`);
  }
}
