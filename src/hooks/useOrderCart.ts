import { useCallback, useMemo, useState } from 'react';
import { MenuItem, OrderLineItem, OrderType, PaymentMethod, SCHEMA_LIMITS } from '../types/pos';

export function useOrderCart() {
  const [items, setItems] = useState<OrderLineItem[]>([]);
  const [customerOrTable, setCustomerOrTable] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('local');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [notes, setNotes] = useState('');

  const addItem = useCallback((menuItem: MenuItem) => {
    if (!menuItem.available) return;
    setItems((prev) => {
      const existingIndex = prev.findIndex((entry) => entry.menuItemId === menuItem.id);
      if (existingIndex >= 0) {
        const next = [...prev];
        const current = next[existingIndex];
        if (current.quantity >= SCHEMA_LIMITS.ITEM_QTY_MAX) return prev;
        next[existingIndex] = { ...current, quantity: current.quantity + 1 };
        return next;
      }
      if (prev.length >= SCHEMA_LIMITS.ORDER_ITEMS_MAX) return prev;
      return [
        ...prev,
        {
          menuItemId: menuItem.id,
          name: menuItem.name,
          price: menuItem.price,
          quantity: 1,
          note: '',
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((menuItemId: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.menuItemId !== menuItemId) return item;
          const nextQty = Math.min(SCHEMA_LIMITS.ITEM_QTY_MAX, item.quantity + delta);
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const updateItemNote = useCallback((menuItemId: string, note: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.menuItemId === menuItemId
          ? { ...item, note: note.slice(0, SCHEMA_LIMITS.ITEM_NOTE_MAX) }
          : item
      )
    );
  }, []);

  const removeItem = useCallback((menuItemId: string) => {
    setItems((prev) => prev.filter((item) => item.menuItemId !== menuItemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCustomerOrTable('');
    setPaymentMethod('efectivo');
    setNotes('');
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const quantityByMenuId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.menuItemId, item.quantity);
    }
    return map;
  }, [items]);

  return {
    items,
    customerOrTable,
    setCustomerOrTable,
    orderType,
    setOrderType,
    paymentMethod,
    setPaymentMethod,
    notes,
    setNotes,
    addItem,
    updateQuantity,
    updateItemNote,
    removeItem,
    clearCart,
    itemCount,
    total,
    quantityByMenuId,
  };
}
