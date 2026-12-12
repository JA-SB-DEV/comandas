import { useCallback, useMemo, useState } from 'react';
import { MenuItem, OrderLineItem, OrderType, SCHEMA_LIMITS } from '../types/pos';

export function useOrderCart() {
  const [items, setItems] = useState<OrderLineItem[]>([]);
  const [customerOrTable, setCustomerOrTable] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('local');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [notes, setNotes] = useState('');

  const itemsSubtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const effectiveDeliveryFee = orderType === 'domicilio' ? Math.max(0, deliveryFee) : 0;

  const total = useMemo(
    () => itemsSubtotal + effectiveDeliveryFee,
    [itemsSubtotal, effectiveDeliveryFee]
  );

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
    setDeliveryAddress('');
    setDeliveryPhone('');
    setDeliveryFee(0);
    setNotes('');
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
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
    deliveryAddress,
    setDeliveryAddress,
    deliveryPhone,
    setDeliveryPhone,
    deliveryFee,
    setDeliveryFee,
    notes,
    setNotes,
    addItem,
    updateQuantity,
    updateItemNote,
    removeItem,
    clearCart,
    itemCount,
    itemsSubtotal,
    effectiveDeliveryFee,
    total,
    quantityByMenuId,
  };
}
