import { useCallback, useMemo, useState } from 'react';
import {
  BasePaymentMethod,
  MenuItem,
  OrderLineItem,
  OrderType,
  PaymentMethod,
  PaymentSplit,
  SCHEMA_LIMITS,
} from '../types/pos';

export function useOrderCart() {
  const [items, setItems] = useState<OrderLineItem[]>([]);
  const [customerOrTable, setCustomerOrTable] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('local');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [splitPrimaryMethod, setSplitPrimaryMethod] = useState<BasePaymentMethod>('efectivo');
  const [splitSecondaryMethod, setSplitSecondaryMethod] =
    useState<BasePaymentMethod>('transferencia');
  const [splitPrimaryAmount, setSplitPrimaryAmount] = useState(0);
  const [cashReceived, setCashReceived] = useState(0);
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

  const handleSelectPaymentMethod = useCallback(
    (next: PaymentMethod) => {
      setPaymentMethod(next);
      if (next === 'mixto' && splitPrimaryAmount === 0 && total > 0) {
        setSplitPrimaryAmount(Math.round(total / 2));
      }
      if (next !== 'efectivo' && next !== 'mixto') {
        setCashReceived(0);
      }
    },
    [splitPrimaryAmount, total]
  );

  const handleChangeSplitPrimaryMethod = useCallback(
    (next: BasePaymentMethod) => {
      setSplitPrimaryMethod(next);
      if (next === splitSecondaryMethod) {
        setSplitSecondaryMethod(next === 'efectivo' ? 'transferencia' : 'efectivo');
      }
    },
    [splitSecondaryMethod]
  );

  const handleChangeSplitSecondaryMethod = useCallback(
    (next: BasePaymentMethod) => {
      setSplitSecondaryMethod(next);
      if (next === splitPrimaryMethod) {
        setSplitPrimaryMethod(next === 'efectivo' ? 'transferencia' : 'efectivo');
      }
    },
    [splitPrimaryMethod]
  );

  const paymentSplit: PaymentSplit | undefined = useMemo(() => {
    if (paymentMethod !== 'mixto') return undefined;
    const clampedPrimary = Math.min(total, Math.max(0, Math.round(splitPrimaryAmount)));
    return {
      primaryMethod: splitPrimaryMethod,
      primaryAmount: clampedPrimary,
      secondaryMethod: splitSecondaryMethod,
      secondaryAmount: Math.max(0, total - clampedPrimary),
    };
  }, [paymentMethod, splitPrimaryMethod, splitSecondaryMethod, splitPrimaryAmount, total]);

  const cashDue = useMemo(() => {
    if (paymentMethod === 'efectivo') return total;
    if (paymentMethod === 'mixto' && paymentSplit) {
      if (paymentSplit.primaryMethod === 'efectivo') return paymentSplit.primaryAmount;
      if (paymentSplit.secondaryMethod === 'efectivo') return paymentSplit.secondaryAmount;
    }
    return 0;
  }, [paymentMethod, paymentSplit, total]);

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
    setPaymentMethod('efectivo');
    setSplitPrimaryMethod('efectivo');
    setSplitSecondaryMethod('transferencia');
    setSplitPrimaryAmount(0);
    setCashReceived(0);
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
    paymentMethod,
    setPaymentMethod: handleSelectPaymentMethod,
    splitPrimaryMethod,
    setSplitPrimaryMethod: handleChangeSplitPrimaryMethod,
    splitSecondaryMethod,
    setSplitSecondaryMethod: handleChangeSplitSecondaryMethod,
    splitPrimaryAmount,
    setSplitPrimaryAmount,
    paymentSplit,
    cashDue,
    cashReceived,
    setCashReceived,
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
