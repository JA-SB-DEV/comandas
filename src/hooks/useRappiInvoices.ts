import { collection, limit, onSnapshot, query, Timestamp, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { db } from '../services/firebase';
import { handleFirestoreError, OperationType } from '../services/firestoreErrors';
import { RappiInvoice } from '../types/pos';

export function useRappiInvoices(authReady: boolean, uid: string | null) {
  const [invoices, setInvoices] = useState<RappiInvoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      setInvoices([]);
      setLoading(false);
      return;
    }

    const path = 'dailyRappiOrders';
    const rappiQuery = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(200)
    );

    const unsubscribe = onSnapshot(
      rappiQuery,
      (snapshot) => {
        const loaded: RappiInvoice[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(data.ownerId ?? ''),
            product: String(data.product ?? ''),
            amount: Number(data.amount ?? 0),
            serviceDate: String(data.serviceDate ?? ''),
            createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
          };
        });

        loaded.sort((a, b) => {
          const timeA = a.createdAt?.getTime() ?? 0;
          const timeB = b.createdAt?.getTime() ?? 0;
          return timeB - timeA;
        });

        setInvoices(loaded);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch {
          // Structured error logged in console
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  return { invoices, loading };
}
