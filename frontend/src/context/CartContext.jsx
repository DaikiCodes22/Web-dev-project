import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);
const KEY = 'apd_cart';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } });
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(items)); }, [items]);

  const add = (p, quantity = 1) => setItems((cur) => {
    const found = cur.find((i) => i.productId === p.id);
    const max = p.sellableStock ?? Infinity;
    if (found) return cur.map((i) => (i.productId === p.id ? { ...i, quantity: Math.min(i.quantity + quantity, max) } : i));
    return [...cur, { productId: p.id, name: p.name, packSize: p.packSize, imageUrl: p.imageUrl || null, price: p.yourPrice ?? p.unitPrice, max, quantity: Math.min(quantity, max) }];
  });
  const setQty = (productId, quantity) => setItems((cur) => cur.map((i) => (i.productId === productId ? { ...i, quantity: Math.max(1, Math.min(quantity, i.max)) } : i)));
  const remove = (productId) => setItems((cur) => cur.filter((i) => i.productId !== productId));
  const clear = () => setItems([]);

  const value = useMemo(() => ({
    items, add, setQty, remove, clear,
    count: items.reduce((s, i) => s + i.quantity, 0),
    total: items.reduce((s, i) => s + i.quantity * i.price, 0),
  }), [items]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
