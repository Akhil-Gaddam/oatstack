import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { PRODUCTS, STORE_CONFIG } from '../data/products';
import { useStore } from './StoreContext';

const CART_STORAGE_KEY = 'oat_stack_cart_v1';

const CartContext = createContext(null);

function loadInitialCart() {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.cartItemId === 'string' &&
          typeof item.name === 'string' &&
          Number.isFinite(Number(item.unitPrice)) &&
          Number.isFinite(Number(item.quantity)) &&
          Number(item.quantity) > 0
      )
      .reduce((acc, item) => {
        if (item.productId?.startsWith('custom-')) {
          acc.push(item);
          return acc;
        }
        const catalogProduct = PRODUCTS.find((p) => p.id === item.productId);
        if (!catalogProduct) {
          acc.push(item);
          return acc;
        }
        acc.push({
          ...item,
          name: catalogProduct.name,
          unitPrice: catalogProduct.price,
          image: catalogProduct.image,
        });
        return acc;
      }, []);
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { products } = useStore();
  const [items, setItems] = useState(loadInitialCart);
  const [toastMessage, setToastMessage] = useState('');
  const [storageError, setStorageError] = useState(null);
  const toastTimerRef = useRef(null);

  // Sync live owner menu edits (name, selling price, photo) into active customer carts
  useEffect(() => {
    setItems((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        if (item.productId?.startsWith('custom-')) return item;
        const liveProduct = products.find((p) => p.id === item.productId);
        if (!liveProduct) return item;
        if (
          item.name === liveProduct.name &&
          Number(item.unitPrice) === Number(liveProduct.price) &&
          item.image === liveProduct.image
        ) {
          return item;
        }
        changed = true;
        return {
          ...item,
          name: liveProduct.name,
          unitPrice: liveProduct.price,
          image: liveProduct.image,
        };
      });
      return changed ? next : prev;
    });
  }, [products]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      setStorageError(null);
    } catch {
      setStorageError('Unable to save cart locally. Please check browser storage settings.');
    }
  }, [items]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
    }, 2800);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage('');
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
  }, []);

  const addItem = useCallback(
    (
      {
        cartItemId,
        productId,
        name,
        subtitle = '',
        unitPrice,
        image,
        isCustomStack = false,
        customBuild = null,
      },
      quantity = 1
    ) => {
      const qtyToAdd = Math.max(1, Number(quantity) || 1);
      const priceNum = Number(unitPrice) || 0;
      const key = cartItemId || `${productId}::${subtitle}`;

      setItems((prev) => {
        const existingIndex = prev.findIndex((entry) => entry.cartItemId === key);
        if (existingIndex >= 0) {
          return prev.map((entry, idx) =>
            idx === existingIndex
              ? { ...entry, quantity: entry.quantity + qtyToAdd }
              : entry
          );
        }
        return [
          ...prev,
          {
            cartItemId: key,
            productId,
            name,
            subtitle,
            unitPrice: priceNum,
            quantity: qtyToAdd,
            image,
            isCustomStack: Boolean(isCustomStack || productId?.startsWith('custom-')),
            ...(customBuild ? { customBuild } : {}),
          },
        ];
      });

      showToast(`${qtyToAdd}× ${name} added to cart`);
    },
    [showToast]
  );

  const updateQuantity = useCallback((cartItemId, delta) => {
    setItems((prev) =>
      prev.map((entry) => {
        if (entry.cartItemId !== cartItemId) return entry;
        return { ...entry, quantity: Math.max(1, entry.quantity + delta) };
      })
    );
  }, []);

  const removeItem = useCallback((cartItemId) => {
    setItems((prev) => prev.filter((entry) => entry.cartItemId !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totals = useMemo(() => {
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const packagingFee = items.length > 0 ? STORE_CONFIG.packagingFee : 0;
    const totalBeforeDelivery = subtotal + packagingFee;
    return {
      totalItems,
      subtotal,
      packagingFee,
      totalBeforeDelivery,
    };
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      ...totals,
      storageError,
      toastMessage,
      showToast,
      dismissToast,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [items, totals, storageError, toastMessage, showToast, dismissToast, addItem, updateQuantity, removeItem, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
