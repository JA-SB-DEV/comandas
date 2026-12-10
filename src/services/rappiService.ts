import { collection, deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { SCHEMA_LIMITS } from '../types/pos';
import { getTodayServiceDate, sanitizeText } from '../utils/formatters';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';

const RAPPI_COLLECTION = 'dailyRappiOrders';

export async function addRappiInvoice(
  ownerId: string,
  rawProduct: string,
  rawAmount: number
): Promise<string> {
  const product = sanitizeText(rawProduct, SCHEMA_LIMITS.RAPPI_PRODUCT_MAX);
  const amount = Math.min(
    SCHEMA_LIMITS.PRICE_MAX,
    Math.max(0, Math.round(Number(rawAmount) || 0))
  );

  if (!product) {
    throw new Error('Escribe el producto o referencia de la factura Rappi.');
  }
  if (amount <= 0) {
    throw new Error('Ingresa un valor mayor a $ 0 para la factura Rappi.');
  }

  const docRef = doc(collection(db, RAPPI_COLLECTION));
  try {
    await setDoc(docRef, {
      ownerId,
      product,
      amount,
      serviceDate: getTodayServiceDate(),
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${RAPPI_COLLECTION}/${docRef.id}`);
  }
}

export async function deleteRappiInvoice(invoiceId: string): Promise<void> {
  const docRef = doc(db, RAPPI_COLLECTION, invoiceId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${RAPPI_COLLECTION}/${invoiceId}`);
  }
}
