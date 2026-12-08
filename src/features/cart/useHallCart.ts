import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CartItem, MenuItem, PriceVariant } from '../../types/menu';

const STORAGE_KEY = 'volna_lounge_hall_cart_v1';

export function buildCartKey(itemId: string, variantLabel?: string): string {
  return variantLabel ? `${itemId}::${variantLabel}` : itemId;
}

function loadCartFromStorage(): CartItem[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (entry): entry is CartItem =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as CartItem).key === 'string' &&
        typeof (entry as CartItem).itemId === 'string' &&
        typeof (entry as CartItem).name === 'string' &&
        typeof (entry as CartItem).price === 'number' &&
        typeof (entry as CartItem).quantity === 'number' &&
        (entry as CartItem).quantity > 0,
    );
  } catch {
    return [];
  }
}

export interface HallCartApi {
  items: readonly CartItem[];
  totalCount: number;
  totalPrice: number;
  addMenuItem: (item: MenuItem, variant?: PriceVariant) => void;
  addCustomItem: (item: Omit<CartItem, 'quantity'>) => void;
  incrementKey: (key: string) => void;
  decrementKey: (key: string) => void;
  clearCart: () => void;
  getItemQuantity: (itemId: string) => number;
  getVariantQuantity: (itemId: string, variantLabel?: string) => number;
  formatOrderText: () => string;
}

export function useHallCart(): HallCartApi {
  const [items, setItems] = useState<CartItem[]>(loadCartFromStorage);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota or private mode restrictions
    }
  }, [items]);

  const addMenuItem = useCallback((item: MenuItem, variant?: PriceVariant) => {
    const chosenVariant = variant ?? item.variants?.[0];
    const variantLabel = chosenVariant?.label;
    const price = chosenVariant ? chosenVariant.price : item.price;
    const key = buildCartKey(item.id, variantLabel);

    setItems((prev) => {
      const existing = prev.find((entry) => entry.key === key);
      if (existing) {
        return prev.map((entry) =>
          entry.key === key
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry,
        );
      }
      return [
        ...prev,
        {
          key,
          itemId: item.id,
          name: item.name,
          variantLabel,
          price,
          quantity: 1,
          weight: item.weight,
          sectionId: item.sectionId,
        },
      ];
    });
  }, []);

  const addCustomItem = useCallback((payload: Omit<CartItem, 'quantity'>) => {
    setItems((prev) => {
      const existing = prev.find((entry) => entry.key === payload.key);
      if (existing) {
        return prev.map((entry) =>
          entry.key === payload.key
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry,
        );
      }
      return [...prev, { ...payload, quantity: 1 }];
    });
  }, []);

  const incrementKey = useCallback((key: string) => {
    setItems((prev) =>
      prev.map((entry) =>
        entry.key === key
          ? { ...entry, quantity: entry.quantity + 1 }
          : entry,
      ),
    );
  }, []);

  const decrementKey = useCallback((key: string) => {
    setItems((prev) =>
      prev
        .map((entry) =>
          entry.key === key
            ? { ...entry, quantity: entry.quantity - 1 }
            : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemQuantities = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of items) {
      map.set(entry.itemId, (map.get(entry.itemId) ?? 0) + entry.quantity);
    }
    return map;
  }, [items]);

  const keyQuantities = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of items) {
      map.set(entry.key, entry.quantity);
    }
    return map;
  }, [items]);

  const getItemQuantity = useCallback(
    (itemId: string) => itemQuantities.get(itemId) ?? 0,
    [itemQuantities],
  );

  const getVariantQuantity = useCallback(
    (itemId: string, variantLabel?: string) =>
      keyQuantities.get(buildCartKey(itemId, variantLabel)) ?? 0,
    [keyQuantities],
  );

  const totalCount = useMemo(
    () => items.reduce((sum, entry) => sum + entry.quantity, 0),
    [items],
  );

  const totalPrice = useMemo(
    () => items.reduce((sum, entry) => sum + entry.price * entry.quantity, 0),
    [items],
  );

  const formatOrderText = useCallback(() => {
    if (items.length === 0) {
      return '';
    }
    const lines = items.map((entry, index) => {
      const variantPart = entry.variantLabel ? ` (${entry.variantLabel})` : '';
      const notePart = entry.note ? ` [${entry.note}]` : '';
      const lineTotal = (entry.price * entry.quantity).toLocaleString('ru-RU');
      return `${index + 1}. ${entry.name}${variantPart}${notePart} × ${entry.quantity} — ${lineTotal} ₽`;
    });
    lines.push('');
    lines.push(`Итого: ${totalPrice.toLocaleString('ru-RU')} ₽`);
    return `Мой выбор — Волна Лаундж:\n${lines.join('\n')}`;
  }, [items, totalPrice]);

  return useMemo(
    () => ({
      items,
      totalCount,
      totalPrice,
      addMenuItem,
      addCustomItem,
      incrementKey,
      decrementKey,
      clearCart,
      getItemQuantity,
      getVariantQuantity,
      formatOrderText,
    }),
    [
      items,
      totalCount,
      totalPrice,
      addMenuItem,
      addCustomItem,
      incrementKey,
      decrementKey,
      clearCart,
      getItemQuantity,
      getVariantQuantity,
      formatOrderText,
    ],
  );
}
