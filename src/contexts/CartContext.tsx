'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

export interface CartItemView {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  sku: string;
  size: string;
  color: string;
  unitPriceCents: number;
  stockCount: number;
  imageUrl: string | null;
  quantity: number;
  customMeasurementsJson?: string | null;
}

interface CartContextValue {
  items: CartItemView[];
  itemCount: number;
  subtotalCents: number;
  isOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: CartItemView) => Promise<void>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  promoCode: string;
  setPromoCode: (code: string) => void;
}

const STORAGE_KEY = 'an_cart_v1';
const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<CartItemView[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [syncedUserId, setSyncedUserId] = useState<string | null>(null);

  // Hydrate guest cart initially
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Sync with DB when user signs in
  useEffect(() => {
    if (authLoading) return;
    if (user && syncedUserId !== user.id) {
      setSyncedUserId(user.id);
      const guestRaw = localStorage.getItem(STORAGE_KEY);
      const guestItems = guestRaw ? JSON.parse(guestRaw) : [];

      fetch('/api/cart/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: Array.isArray(guestItems) ? guestItems : [] }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data.items)) {
            setItems(data.items);
            localStorage.removeItem(STORAGE_KEY);
          }
        })
        .catch(() => {});
    }
  }, [user, authLoading, syncedUserId]);

  const persistGuest = (next: CartItemView[]) => {
    setItems(next);
    if (!user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  };

  const addItem = useCallback(
    async (incoming: CartItemView) => {
      if (user) {
        const res = await fetch('/api/cart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            variantId: incoming.variantId,
            quantity: incoming.quantity,
            customMeasurementsJson: incoming.customMeasurementsJson ?? null,
          }),
        });
        const data = await res.json();
        if (Array.isArray(data.items)) setItems(data.items);
      } else {
        setItems((prev) => {
          const existing = prev.find((i) => i.variantId === incoming.variantId);
          const next = existing
            ? prev.map((i) =>
                i.variantId === incoming.variantId
                  ? { ...i, quantity: Math.min(i.stockCount || 10, i.quantity + incoming.quantity) }
                  : i
              )
            : [...prev, incoming];
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          return next;
        });
      }
      setIsOpen(true);
    },
    [user]
  );

  const updateQuantity = useCallback(
    async (variantId: string, quantity: number) => {
      if (user) {
        const res = await fetch('/api/cart', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ variantId, quantity }),
        });
        const data = await res.json();
        if (Array.isArray(data.items)) setItems(data.items);
      } else {
        const next =
          quantity <= 0
            ? items.filter((i) => i.variantId !== variantId)
            : items.map((i) =>
                i.variantId === variantId ? { ...i, quantity: Math.min(i.stockCount || 10, quantity) } : i
              );
        persistGuest(next);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, items]
  );

  const removeItem = useCallback(
    async (variantId: string) => {
      if (user) {
        const res = await fetch(`/api/cart?variantId=${encodeURIComponent(variantId)}`, { method: 'DELETE' });
        const data = await res.json();
        if (Array.isArray(data.items)) setItems(data.items);
      } else {
        persistGuest(items.filter((i) => i.variantId !== variantId));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, items]
  );

  const clearCart = useCallback(async () => {
    if (user) {
      await fetch('/api/cart', { method: 'DELETE' });
    }
    setItems([]);
    setPromoCode('');
    localStorage.removeItem(STORAGE_KEY);
  }, [user]);

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotalCents,
        isOpen,
        openDrawer: () => setIsOpen(true),
        closeDrawer: () => setIsOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        promoCode,
        setPromoCode,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
