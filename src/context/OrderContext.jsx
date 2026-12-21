import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  playIndicationSound,
  showBrowserNotification,
  unlockNotificationAudio,
} from '../utils/notifications';

const ORDERS_CACHE_KEY = 'oat_stack_orders_cache_v1';
const MY_ORDER_IDS_KEY = 'oat_stack_my_orders_v1';
const MY_PHONE_KEY = 'oat_stack_my_phone_v1';
const CUSTOMER_NOTIFS_KEY = 'oat_stack_customer_notifs_v1';
const CUSTOMER_SOUND_KEY = 'oat_stack_customer_sound_v1';

function loadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

const OrderContext = createContext(null);

export function OrderProvider({ children }) {
  const [orders, setOrders] = useState(() => loadJson(ORDERS_CACHE_KEY, []));
  const [myOrderIds, setMyOrderIds] = useState(() => loadJson(MY_ORDER_IDS_KEY, []));
  const [myPhone, setMyPhone] = useState(() => {
    try {
      return window.localStorage.getItem(MY_PHONE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [cloudError, setCloudError] = useState(null);
  const [retryTick, setRetryTick] = useState(0);

  const [customerNotifications, setCustomerNotifications] = useState(() =>
    loadJson(CUSTOMER_NOTIFS_KEY, [])
  );
  const [customerSoundEnabled, setCustomerSoundEnabled] = useState(() => {
    try {
      const saved = window.localStorage.getItem(CUSTOMER_SOUND_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [activeAlertToast, setActiveAlertToast] = useState(null);

  const prevOrdersMapRef = useRef(null);
  const soundEnabledRef = useRef(customerSoundEnabled);
  const myOrderIdsRef = useRef(myOrderIds);
  const myPhoneRef = useRef(myPhone);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    soundEnabledRef.current = customerSoundEnabled;
    try {
      window.localStorage.setItem(CUSTOMER_SOUND_KEY, String(customerSoundEnabled));
    } catch {
      // Ignore storage error
    }
  }, [customerSoundEnabled]);

  useEffect(() => {
    myOrderIdsRef.current = myOrderIds;
  }, [myOrderIds]);

  useEffect(() => {
    myPhoneRef.current = myPhone;
  }, [myPhone]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CUSTOMER_NOTIFS_KEY,
        JSON.stringify(customerNotifications.slice(0, 20))
      );
    } catch {
      // Ignore storage error
    }
  }, [customerNotifications]);

  // Unlock browser Web Audio on first user interaction anywhere in app
  useEffect(() => {
    const handleUnlock = () => unlockNotificationAudio();
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const pushCustomerNotification = useCallback((notif) => {
    const item = {
      id: `cn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAtMs: Date.now(),
      read: false,
      ...notif,
    };
    setCustomerNotifications((prev) => [item, ...prev].slice(0, 20));
    setActiveAlertToast(item);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setActiveAlertToast(null);
    }, 8000);

    if (soundEnabledRef.current && notif.soundKind) {
      playIndicationSound(notif.soundKind);
    }
    showBrowserNotification(item.title, item.message);
  }, []);

  const toggleCustomerSound = useCallback(() => {
    unlockNotificationAudio();
    setCustomerSoundEnabled((prev) => {
      const next = !prev;
      if (next) playIndicationSound('order_accepted');
      return next;
    });
  }, []);

  const markAllCustomerNotifsRead = useCallback(() => {
    setCustomerNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearCustomerNotifs = useCallback(() => {
    setCustomerNotifications([]);
    setActiveAlertToast(null);
  }, []);

  const dismissAlertToast = useCallback(() => {
    setActiveAlertToast(null);
  }, []);

  const reconnectOrders = useCallback(() => {
    setCloudError(null);
    setOrdersLoading(true);
    setRetryTick((t) => t + 1);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage failures
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MY_ORDER_IDS_KEY, JSON.stringify(myOrderIds));
    } catch {
      // Ignore storage failures
    }
  }, [myOrderIds]);

  useEffect(() => {
    try {
      if (myPhone) {
        window.localStorage.setItem(MY_PHONE_KEY, myPhone);
      }
    } catch {
      // Ignore storage failures
    }
  }, [myPhone]);

  useEffect(() => {
    const ordersQuery = query(
      collection(db, 'orders'),
      orderBy('createdAtMs', 'desc')
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

        // Detect live status transitions for this customer's orders
        if (prevOrdersMapRef.current !== null) {
          const prevMap = prevOrdersMapRef.current;
          const idSet = new Set(myOrderIdsRef.current);
          const phoneClean = String(myPhoneRef.current || '').replace(/\D/g, '');

          list.forEach((order) => {
            const isMine =
              idSet.has(order.orderId) ||
              (phoneClean &&
                String(order.customerPhone || '').replace(/\D/g, '') === phoneClean);
            if (!isMine) return;

            const prev = prevMap.get(order.orderId);
            if (!prev) return;
            const isDelivery = order.orderType === 'Delivery';

            if (prev.status !== order.status) {
              if (order.status === 'accepted') {
                if (order.paymentMode === 'online' && !order.isPaid) {
                  pushCustomerNotification({
                    orderId: order.orderId,
                    kind: 'pay_online',
                    soundKind: 'order_accepted_pay_online',
                    title: `Order #${order.orderId} Accepted · Pay Online!`,
                    message:
                      'Stall accepted your order! Tap Pay Online Now so preparation proceeds.',
                    actionUrl: `/pay?order=${encodeURIComponent(
                      order.orderId
                    )}&amount=${encodeURIComponent(order.total)}`,
                  });
                } else {
                  pushCustomerNotification({
                    orderId: order.orderId,
                    kind: 'accepted',
                    soundKind: 'order_accepted',
                    title: `Order #${order.orderId} Accepted!`,
                    message: isDelivery
                      ? 'Freshly preparing your stack for 2 km delivery now.'
                      : 'Freshly preparing your stack at the stall now.',
                    actionUrl: '/orders',
                  });
                }
              } else if (order.status === 'ready') {
                pushCustomerNotification({
                  orderId: order.orderId,
                  kind: 'ready',
                  soundKind: 'order_ready',
                  title: isDelivery
                    ? `Order #${order.orderId} Out for Delivery!`
                    : `Order #${order.orderId} Ready for Pickup!`,
                  message: isDelivery
                    ? 'Fresh & packed! Our rider is heading to your address.'
                    : 'Your stack is fresh and waiting at the OAT STACK counter!',
                  actionUrl: '/orders',
                });
              } else if (order.status === 'completed') {
                pushCustomerNotification({
                  orderId: order.orderId,
                  kind: 'completed',
                  soundKind: 'order_completed',
                  title: `Order #${order.orderId} Completed!`,
                  message: 'Thank you for choosing OAT STACK. Enjoy your meal!',
                  actionUrl: '/orders',
                });
              } else if (order.status === 'cancelled') {
                pushCustomerNotification({
                  orderId: order.orderId,
                  kind: 'cancelled',
                  soundKind: 'order_cancelled',
                  title: `Order #${order.orderId} Cancelled`,
                  message: order.cancelReason || 'Cancelled by stall counter.',
                  actionUrl: '/orders',
                });
              }
            } else if (!prev.isPaid && order.isPaid && order.paymentMode === 'online') {
              pushCustomerNotification({
                orderId: order.orderId,
                kind: 'paid',
                soundKind: 'order_completed',
                title: `Payment Verified for #${order.orderId} ✓`,
                message: 'Your UPI payment was confirmed by the stall.',
                actionUrl: '/orders',
              });
            }
          });
        }

        const nextMap = new Map();
        list.forEach((o) => nextMap.set(o.orderId, o));
        prevOrdersMapRef.current = nextMap;

        setOrders(list);
        setOrdersLoading(false);
        setCloudError(null);
      },
      (err) => {
        setOrdersLoading(false);
        setCloudError(err?.message || 'Unable to sync live orders.');
      }
    );

    return () => unsubscribe();
  }, [retryTick, pushCustomerNotification]);

  const placeDirectOrder = useCallback(
    async ({
      customerName,
      customerPhone,
      orderType,
      paymentMode,
      deliveryAddress,
      notes,
      items,
      subtotal,
      packagingFee,
      deliveryFee,
      total,
    }) => {
      const cleanPhone = String(customerPhone || '').trim();
      const orderId = `OS-${String(Date.now()).slice(-4)}${Math.floor(Math.random() * 10)}`;
      const now = Date.now();
      const cleanItems = items.map((item) => ({
        cartItemId: item.cartItemId,
        productId: item.productId,
        name: item.name,
        subtitle: item.subtitle || '',
        unitPrice: Number(item.unitPrice) || 0,
        quantity: Number(item.quantity) || 1,
        image: item.image || '',
        isCustomStack: Boolean(item.isCustomStack || item.productId?.startsWith('custom-')),
        ...(item.customBuild ? { customBuild: item.customBuild } : {}),
      }));

      const orderDoc = {
        orderId,
        customerName: String(customerName || '').trim(),
        customerPhone: cleanPhone,
        orderType,
        paymentMode,
        deliveryAddress: orderType === 'Delivery' ? String(deliveryAddress || '').trim() : '',
        notes: String(notes || '').trim(),
        items: cleanItems,
        subtotal: Number(subtotal) || 0,
        packagingFee: Number(packagingFee) || 0,
        deliveryFee: Number(deliveryFee) || 0,
        total: Number(total) || 0,
        status: 'pending',
        isPaid: false,
        paymentStatus: paymentMode === 'online' ? 'awaiting_payment' : 'pay_at_stall_or_delivery',
        cancelReason: '',
        createdAtMs: now,
        createdAtIso: new Date(now).toISOString(),
        updatedAtMs: now,
      };

      await Promise.race([
        setDoc(doc(db, 'orders', orderId), orderDoc),
        new Promise((_, reject) =>
          setTimeout(
            () =>
              reject(
                new Error(
                  'Live database connection timed out. Please verify Firestore Database is enabled in Firebase Console or use WhatsApp below.'
                )
              ),
            8000
          )
        ),
      ]);

      setOrders((prev) => {
        if (prev.some((o) => o.orderId === orderId)) return prev;
        return [orderDoc, ...prev];
      });
      setMyOrderIds((prev) => (prev.includes(orderId) ? prev : [orderId, ...prev]));
      if (cleanPhone) {
        setMyPhone(cleanPhone);
      }

      unlockNotificationAudio();
      if (soundEnabledRef.current) {
        playIndicationSound('order_placed');
      }

      return orderDoc;
    },
    []
  );

  const updateOrderStatus = useCallback(async (orderId, nextStatus, cancelReason = '') => {
    const patch = {
      status: nextStatus,
      updatedAtMs: Date.now(),
      ...(cancelReason ? { cancelReason } : {}),
    };
    setOrders((prev) =>
      prev.map((o) => (o.orderId === orderId ? { ...o, ...patch } : o))
    );
    await updateDoc(doc(db, 'orders', orderId), patch);
  }, []);

  const toggleOrderPaid = useCallback(async (orderId, nextPaid) => {
    const patch = {
      isPaid: Boolean(nextPaid),
      paymentStatus: nextPaid ? 'paid' : 'awaiting_payment',
      ...(nextPaid ? { collectedVia: 'Online UPI Verified' } : { collectedVia: '' }),
      updatedAtMs: Date.now(),
    };
    setOrders((prev) =>
      prev.map((o) => (o.orderId === orderId ? { ...o, ...patch } : o))
    );
    await updateDoc(doc(db, 'orders', orderId), patch);
  }, []);

  const completeOrderWithPayment = useCallback(
    async (orderId, collectedVia = 'Cash') => {
      const now = Date.now();
      const patch = {
        status: 'completed',
        isPaid: true,
        paymentStatus: 'paid',
        collectedVia,
        updatedAtMs: now,
      };
      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? { ...o, ...patch } : o))
      );
      await updateDoc(doc(db, 'orders', orderId), patch);
    },
    []
  );

  const reportCustomerPayment = useCallback(
    async (orderId, { upiRef = '', paymentApp = 'UPI App' } = {}) => {
      const now = Date.now();
      const patch = {
        paymentStatus: 'customer_reported_paid',
        upiRef: String(upiRef || '').trim(),
        paymentApp: String(paymentApp || 'UPI App').trim(),
        paymentReportedAtMs: now,
        updatedAtMs: now,
      };
      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? { ...o, ...patch } : o))
      );
      await updateDoc(doc(db, 'orders', orderId), patch);
    },
    []
  );

  const myOrders = useMemo(() => {
    const idSet = new Set(myOrderIds);
    return orders.filter(
      (order) => idSet.has(order.orderId) || (myPhone && order.customerPhone === myPhone)
    );
  }, [orders, myOrderIds, myPhone]);

  const unpaidAcceptedOnlineOrders = useMemo(
    () =>
      myOrders.filter(
        (o) =>
          (o.status === 'accepted' || o.status === 'ready') &&
          o.paymentMode === 'online' &&
          !o.isPaid &&
          o.paymentStatus !== 'customer_reported_paid'
      ),
    [myOrders]
  );

  // Repeat a gentle reminder chime every 25s while an accepted online-payment order remains unpaid
  useEffect(() => {
    if (unpaidAcceptedOnlineOrders.length === 0 || !customerSoundEnabled) {
      return undefined;
    }
    const reminderInterval = setInterval(() => {
      if (
        typeof window !== 'undefined' &&
        !window.location.pathname.startsWith('/pay') &&
        document.visibilityState === 'visible'
      ) {
        playIndicationSound('order_accepted_pay_online');
      }
    }, 25000);
    return () => clearInterval(reminderInterval);
  }, [unpaidAcceptedOnlineOrders.length, customerSoundEnabled]);

  const activeMyOrdersCount = useMemo(
    () =>
      myOrders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled').length,
    [myOrders]
  );

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'pending').length,
    [orders]
  );

  const reportedPaymentsCount = useMemo(
    () =>
      orders.filter(
        (o) => o.paymentStatus === 'customer_reported_paid' && !o.isPaid && o.status !== 'cancelled'
      ).length,
    [orders]
  );

  const getOrdersByPhone = useCallback(
    (phone) => {
      const clean = String(phone || '').replace(/\D/g, '');
      if (clean.length !== 10) return [];
      return orders.filter((o) => String(o.customerPhone || '').replace(/\D/g, '') === clean);
    },
    [orders]
  );

  const unreadCustomerNotifCount = useMemo(
    () => customerNotifications.filter((n) => !n.read).length,
    [customerNotifications]
  );

  const value = useMemo(
    () => ({
      orders,
      myOrders,
      myPhone,
      setMyPhone,
      ordersLoading,
      cloudError,
      reconnectOrders,
      activeMyOrdersCount,
      unpaidAcceptedOnlineOrders,
      pendingOrdersCount,
      reportedPaymentsCount,
      customerNotifications,
      unreadCustomerNotifCount,
      customerSoundEnabled,
      toggleCustomerSound,
      markAllCustomerNotifsRead,
      clearCustomerNotifs,
      activeAlertToast,
      dismissAlertToast,
      placeDirectOrder,
      updateOrderStatus,
      toggleOrderPaid,
      completeOrderWithPayment,
      reportCustomerPayment,
      getOrdersByPhone,
    }),
    [
      orders,
      myOrders,
      myPhone,
      ordersLoading,
      cloudError,
      reconnectOrders,
      activeMyOrdersCount,
      unpaidAcceptedOnlineOrders,
      pendingOrdersCount,
      reportedPaymentsCount,
      customerNotifications,
      unreadCustomerNotifCount,
      customerSoundEnabled,
      toggleCustomerSound,
      markAllCustomerNotifsRead,
      clearCustomerNotifs,
      activeAlertToast,
      dismissAlertToast,
      placeDirectOrder,
      updateOrderStatus,
      toggleOrderPaid,
      completeOrderWithPayment,
      reportCustomerPayment,
      getOrdersByPhone,
    ]
  );

  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
}

export function useOrders() {
  const ctx = useContext(OrderContext);
  if (!ctx) {
    throw new Error('useOrders must be used within an OrderProvider');
  }
  return ctx;
}
