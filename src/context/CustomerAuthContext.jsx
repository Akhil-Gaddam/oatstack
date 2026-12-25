import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from './StoreContext';

const CUSTOMER_AUTH_KEY = 'oat_stack_customer_auth_v1';

function loadSavedCustomer() {
  try {
    const raw = window.localStorage.getItem(CUSTOMER_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (!/^\d{10}$/.test(String(parsed.phone || ''))) return null;
    return {
      phone: String(parsed.phone),
      name: String(parsed.name || '').trim(),
      loggedInAtMs: Number(parsed.loggedInAtMs) || Date.now(),
    };
  } catch {
    return null;
  }
}

function generateFourDigitOtp() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

const CustomerAuthContext = createContext(null);

export function CustomerAuthProvider({ children }) {
  const { identifyVisitor } = useStore();
  const [customer, setCustomer] = useState(loadSavedCustomer);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const onSuccessRef = useRef(null);

  useEffect(() => {
    try {
      if (customer) {
        window.localStorage.setItem(CUSTOMER_AUTH_KEY, JSON.stringify(customer));
      } else {
        window.localStorage.removeItem(CUSTOMER_AUTH_KEY);
      }
    } catch {
      // Ignore storage write failures gracefully
    }
  }, [customer]);

  const openLoginModal = useCallback((options = {}) => {
    onSuccessRef.current =
      typeof options?.onSuccess === 'function' ? options.onSuccess : null;
    setIsLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    onSuccessRef.current = null;
    setIsLoginModalOpen(false);
  }, []);

  const requestOtpForPhone = useCallback(async (rawPhone) => {
    const phone = String(rawPhone || '').replace(/\D/g, '');
    if (phone.length !== 10) {
      return { ok: false, error: 'Please enter a valid 10-digit mobile number.' };
    }

    let existingName = '';
    try {
      const snap = await getDoc(doc(db, 'customers', phone));
      if (snap.exists()) {
        existingName = String(snap.data()?.name || '').trim();
      }
    } catch {
      // If offline or rules block read, proceed gracefully and treat as new user if no local name
    }

    const otp = generateFourDigitOtp();
    return {
      ok: true,
      phone,
      otp,
      isReturningUser: Boolean(existingName),
      existingName,
    };
  }, []);

  const completeLogin = useCallback(
    async ({ phone, name }) => {
      const cleanPhone = String(phone || '').replace(/\D/g, '');
      const cleanName = String(name || '').trim();
      const now = Date.now();

      const nextCustomer = {
        phone: cleanPhone,
        name: cleanName,
        loggedInAtMs: now,
      };

      setCustomer(nextCustomer);
      identifyVisitor?.({ name: cleanName, phone: cleanPhone });

      // Save customer profile to Firestore for future returning logins
      setDoc(
        doc(db, 'customers', cleanPhone),
        {
          phone: cleanPhone,
          name: cleanName,
          lastLoginAtMs: now,
          updatedAtIso: new Date(now).toISOString(),
        },
        { merge: true }
      ).catch(() => {});

      const callback = onSuccessRef.current;
      onSuccessRef.current = null;
      setIsLoginModalOpen(false);
      if (typeof callback === 'function') {
        callback(nextCustomer);
      }

      return nextCustomer;
    },
    [identifyVisitor]
  );

  const logoutCustomer = useCallback(() => {
    setCustomer(null);
  }, []);

  const value = useMemo(
    () => ({
      customer,
      isLoggedIn: Boolean(customer?.phone && customer?.name),
      isLoginModalOpen,
      openLoginModal,
      closeLoginModal,
      requestOtpForPhone,
      completeLogin,
      logoutCustomer,
    }),
    [
      customer,
      isLoginModalOpen,
      openLoginModal,
      closeLoginModal,
      requestOtpForPhone,
      completeLogin,
      logoutCustomer,
    ]
  );

  return (
    <CustomerAuthContext.Provider value={value}>
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error('useCustomerAuth must be used within a CustomerAuthProvider');
  }
  return ctx;
}
