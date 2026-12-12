import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { CategoryPriceUpdate, MenuItemDraft, SCHEMA_LIMITS } from '../types/pos';
import { sanitizeText } from '../utils/formatters';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';

const MENU_COLLECTION = 'menuItems';

const SAMPLE_COLOMBIAN_MENU: MenuItemDraft[] = [
  {
    name: 'Hamburguesa Artesanal Clásica',
    category: 'Hamburguesas',
    description: 'Carne 150g a la parrilla, queso doble crema, tocineta, lechuga y salsa de la casa.',
    price: 18000,
    available: true,
  },
  {
    name: 'Hamburguesa Doble Carne',
    category: 'Hamburguesas',
    description: 'Doble carne 300g, doble queso cheddar, cebolla caramelizada y papas a la francesa.',
    price: 25000,
    available: true,
  },
  {
    name: 'Perro Caliente Especial',
    category: 'Perros y Salchipapas',
    description: 'Salchicha americana, queso gratinado, papa ripio, tocineta y salsas.',
    price: 14000,
    available: true,
  },
  {
    name: 'Salchipapa Clásica Personal',
    category: 'Perros y Salchipapas',
    description: 'Papas crujientes, salchicha ranchera, queso costeño rallado y salsa tártara.',
    price: 16000,
    available: true,
  },
  {
    name: 'Pechuga a la Plancha',
    category: 'Platos Fuertes',
    description: 'Pechuga 220g acompañada de papas a la francesa y ensalada fresca.',
    price: 22000,
    available: true,
  },
  {
    name: 'Porción de Papas Francesas',
    category: 'Acompañamientos',
    description: 'Papas doradas con sal marina y salsa de ajo.',
    price: 8000,
    available: true,
  },
  {
    name: 'Limonada Natural',
    category: 'Bebidas',
    description: 'Limonada recién exprimida en vaso de 16 oz bien fría.',
    price: 6000,
    available: true,
  },
  {
    name: 'Gaseosa Personal 400ml',
    category: 'Bebidas',
    description: 'Variedad de sabores bien fríos.',
    price: 4500,
    available: true,
  },
];

function validateDraft(draft: MenuItemDraft) {
  const name = sanitizeText(draft.name, SCHEMA_LIMITS.MENU_NAME_MAX);
  const category = sanitizeText(draft.category, SCHEMA_LIMITS.MENU_CATEGORY_MAX) || 'General';
  const description = sanitizeText(draft.description, SCHEMA_LIMITS.MENU_DESCRIPTION_MAX);
  const price = Math.min(
    SCHEMA_LIMITS.PRICE_MAX,
    Math.max(0, Math.round(Number(draft.price) || 0))
  );

  if (!name) {
    throw new Error('El nombre del producto es obligatorio.');
  }

  return {
    name,
    category,
    description,
    price,
    available: Boolean(draft.available),
  };
}

export async function createMenuItem(ownerId: string, draft: MenuItemDraft): Promise<string> {
  const clean = validateDraft(draft);
  const docRef = doc(collection(db, MENU_COLLECTION));
  try {
    await setDoc(docRef, {
      ownerId,
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${MENU_COLLECTION}/${docRef.id}`);
  }
}

export async function updateMenuItem(itemId: string, draft: MenuItemDraft): Promise<void> {
  const clean = validateDraft(draft);
  const docRef = doc(db, MENU_COLLECTION, itemId);
  try {
    await updateDoc(docRef, {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${MENU_COLLECTION}/${itemId}`);
  }
}

export async function toggleMenuItemAvailability(
  itemId: string,
  available: boolean
): Promise<void> {
  const docRef = doc(db, MENU_COLLECTION, itemId);
  try {
    await updateDoc(docRef, {
      available,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${MENU_COLLECTION}/${itemId}`);
  }
}

export async function deleteMenuItem(itemId: string): Promise<void> {
  const docRef = doc(db, MENU_COLLECTION, itemId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${MENU_COLLECTION}/${itemId}`);
  }
}

export async function bulkUpdateCategoryPrices(
  updates: CategoryPriceUpdate[]
): Promise<number> {
  if (updates.length === 0) return 0;

  const CHUNK_SIZE = 450;
  let updatedCount = 0;

  try {
    for (let i = 0; i < updates.length; i += CHUNK_SIZE) {
      const chunk = updates.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const entry of chunk) {
        const safePrice = Math.min(
          SCHEMA_LIMITS.PRICE_MAX,
          Math.max(0, Math.round(Number(entry.newPrice) || 0))
        );
        const docRef = doc(db, MENU_COLLECTION, entry.itemId);
        batch.update(docRef, {
          price: safePrice,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      updatedCount += chunk.length;
    }
    return updatedCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, MENU_COLLECTION);
  }
}

export async function seedSampleColombianMenu(ownerId: string): Promise<number> {
  const batch = writeBatch(db);
  for (const item of SAMPLE_COLOMBIAN_MENU) {
    const clean = validateDraft(item);
    const docRef = doc(collection(db, MENU_COLLECTION));
    batch.set(docRef, {
      ownerId,
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
    return SAMPLE_COLOMBIAN_MENU.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, MENU_COLLECTION);
  }
}
