import { doc, onSnapshot, Timestamp } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { db } from '../services/firebase';
import { handleFirestoreError, OperationType } from '../services/firestoreErrors';
import { DEFAULT_STORE_NAME, ServiceCounter } from '../types/pos';
import { getTodayServiceDate } from '../utils/formatters';

export function useServiceCounter(authReady: boolean, uid: string | null) {
  const [counter, setCounter] = useState<ServiceCounter | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      setCounter(null);
      setLoading(false);
      return;
    }

    const path = `serviceCounters/${uid}`;
    const docRef = doc(db, 'serviceCounters', uid);

    const unsubscribe = onSnapshot(
      docRef,
      (snap) => {
        if (!snap.exists()) {
          setCounter({
            ownerId: uid,
            storeName: DEFAULT_STORE_NAME,
            currentOrderNumber: 0,
            serviceDate: getTodayServiceDate(),
            updatedAt: null,
          });
        } else {
          const data = snap.data();
          setCounter({
            ownerId: String(data.ownerId ?? uid),
            storeName: String(data.storeName ?? DEFAULT_STORE_NAME),
            currentOrderNumber: Number(data.currentOrderNumber ?? 0),
            serviceDate: String(data.serviceDate ?? getTodayServiceDate()),
            updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
          });
        }
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        try {
          handleFirestoreError(err, OperationType.GET, path);
        } catch {
          // Handled via console structured log; keep UI resilient with defaults
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  return {
    storeName: counter?.storeName || DEFAULT_STORE_NAME,
    currentOrderNumber: counter?.currentOrderNumber ?? 0,
    nextOrderNumber: (counter?.currentOrderNumber ?? 0) + 1,
    serviceDate: counter?.serviceDate || getTodayServiceDate(),
    loading,
  };
}
