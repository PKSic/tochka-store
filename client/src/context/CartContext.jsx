import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);
const CART_KEY = 'tochka_cart_v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((item) => item?.id != null && Number.isSafeInteger(item.quantity) && item.quantity > 0);
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
    }
  }, [items]);

  const addItem = (product, qty = 1) => {
    const maxKeys =
      product.keys_left !== null && product.keys_left !== undefined
        ? Math.max(0, Number(product.keys_left))
        : null;

    if (maxKeys !== null && maxKeys <= 0) {
      return { ok: false, reason: 'out_of_stock', limit: 0 };
    }

    const existing = items.find((item) => item.id === product.id);
    if (existing) {
      const nextQty = existing.quantity + qty;
      if (maxKeys !== null && nextQty > maxKeys) {
        setItems((prev) =>
          prev.map((item) =>
            item.id === product.id
              ? {
                  ...item,
                  quantity: Math.min(item.quantity, maxKeys) || maxKeys,
                  keys_left: maxKeys,
                  keys_total: product.keys_total ?? item.keys_total ?? null,
                }
              : item
          )
        );
        return { ok: false, reason: 'limit', limit: maxKeys };
      }
      setItems((prev) =>
        prev.map((item) =>
          item.id === product.id
            ? {
                ...item,
                quantity: nextQty,
                keys_left: maxKeys,
                keys_total: product.keys_total ?? item.keys_total ?? null,
              }
            : item
        )
      );
      return { ok: true, quantity: nextQty };
    }

    const initialQty = maxKeys !== null ? Math.min(qty, maxKeys) : qty;
    setItems((prev) => [
      ...prev,
      {
        id: product.id,
        title: product.title,
        price: Number(product.price),
        image_url: product.image_url,
        category_name: product.category_name,
        category_slug: product.category_slug,
        mc_versions: product.mc_versions,
        server_core: product.server_core,
        keys_left: maxKeys,
        keys_total: product.keys_total ?? null,
        quantity: initialQty,
      },
    ]);
    return { ok: true, quantity: initialQty };
  };

  const updateQuantity = (productId, nextQty, maxLimit = null) => {
    if (nextQty <= 0) {
      removeItem(productId);
      return { ok: true, quantity: 0 };
    }
    const current = items.find((item) => item.id === productId);
    const limit =
      maxLimit !== null && maxLimit !== undefined
        ? Number(maxLimit)
        : current?.keys_left !== null && current?.keys_left !== undefined
        ? Number(current.keys_left)
        : null;

    if (limit !== null && nextQty > limit) {
      return { ok: false, reason: 'limit', limit };
    }
    setItems((prev) =>
      prev.map((item) =>
        item.id === productId
          ? {
              ...item,
              quantity: nextQty,
              ...(maxLimit !== null && maxLimit !== undefined ? { keys_left: Number(maxLimit) } : {}),
            }
          : item
      )
    );
    return { ok: true, quantity: nextQty };
  };

  const removeItem = (productId) => {
    setItems((prev) => prev.filter((item) => item.id !== productId));
  };

  const clearCart = () => setItems([]);

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        totalCount,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
