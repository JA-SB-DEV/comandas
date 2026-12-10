import { collection, limit, onSnapshot, query, Timestamp, where } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { db } from '../services/firebase';
import { handleFirestoreError, OperationType } from '../services/firestoreErrors';
import { MenuItem } from '../types/pos';

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  return null;
}

export function useMenu(authReady: boolean, uid: string | null) {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const path = 'menuItems';
    const menuQuery = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(200)
    );

    const unsubscribe = onSnapshot(
      menuQuery,
      (snapshot) => {
        const loaded: MenuItem[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(data.ownerId ?? ''),
            name: String(data.name ?? ''),
            category: String(data.category ?? 'General'),
            description: String(data.description ?? ''),
            price: Number(data.price ?? 0),
            available: Boolean(data.available ?? true),
            createdAt: toDate(data.createdAt),
            updatedAt: toDate(data.updatedAt),
          };
        });

        loaded.sort((a, b) => {
          const catDiff = a.category.localeCompare(b.category, 'es');
          if (catDiff !== 0) return catDiff;
          return a.name.localeCompare(b.name, 'es');
        });

        setItems(loaded);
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
              : 'Error cargando el menú desde Firebase.'
          );
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  const categories = useMemo(() => {
    const unique = new Set<string>();
    for (const item of items) {
      if (item.category) unique.add(item.category);
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'es'));
  }, [items]);

  return { items, categories, loading, error };
}
