import React, { createContext, useContext, useState } from 'react';
import { MenuItem, OrderItem } from '../types';

interface CartContextValue {
  items: OrderItem[];
  addItem: (item: MenuItem, options?: { variant?: 'R' | 'L'; addOn?: boolean }) => void;
  updateQty: (menuId: string, delta: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<OrderItem[]>([]);

  const addItem = (item: MenuItem, options?: { variant?: 'R' | 'L'; addOn?: boolean }) => {
    const isLarge = options?.variant === 'L' && item.largePrice != null;
    const basePrice = isLarge ? item.largePrice! : item.price;
    const addOnPrice = options?.addOn && item.addOnPrice ? item.addOnPrice : 0;
    const finalPrice = basePrice + addOnPrice;
    const variantLabel = item.largePrice != null ? (isLarge ? ' (L)' : ' (R)') : '';
    const addOnLabel = options?.addOn && item.addOnName ? ` + ${item.addOnName}` : '';
    const cartKey = `${item.id}-${isLarge ? 'L' : 'R'}-${options?.addOn ? 'A' : 'N'}`;
    const displayName = `${item.name}${variantLabel}${addOnLabel}`;

    setItems((prev) => {
      const existing = prev.find((i) => i.menuId === cartKey);
      if (existing) {
        return prev.map((i) => (i.menuId === cartKey ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { menuId: cartKey, name: displayName, price: finalPrice, qty: 1, isVeg: item.isVeg }];
    });
  };

  const updateQty = (menuId: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((i) => (i.menuId === menuId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);

  return (
    <CartContext.Provider value={{ items, addItem, updateQty, clearCart, totalItems, subtotal }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
