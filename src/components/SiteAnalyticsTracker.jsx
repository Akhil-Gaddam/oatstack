import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { getOrCreateVisitorId, useStore } from '../context/StoreContext';

const VISITOR_SEEN_KEY = 'oat_stack_visitor_seen_v1';
const SESSION_SEEN_KEY = 'oat_stack_session_seen_v1';

function detectDeviceType() {
  if (typeof navigator === 'undefined') return 'Mobile';
  const ua = navigator.userAgent || '';
  if (/Mobi|Android|iPhone|iPad|iPod/i.test(ua)) return 'Mobile';
  return 'Desktop';
}

function resolvePageInfo(pathname) {
  if (pathname === '/') return { pageKey: 'home', productId: null };
  if (pathname.startsWith('/menu')) return { pageKey: 'menu', productId: null };
  if (pathname.startsWith('/product/')) {
    const id = pathname.replace('/product/', '').split('/')[0].trim();
    return { pageKey: 'product', productId: id || null };
  }
  if (pathname.startsWith('/cart')) return { pageKey: 'cart', productId: null };
  if (pathname.startsWith('/checkout')) return { pageKey: 'checkout', productId: null };
  if (pathname.startsWith('/orders')) return { pageKey: 'orders', productId: null };
  if (pathname.startsWith('/pay')) return { pageKey: 'pay', productId: null };
  if (pathname.startsWith('/about')) return { pageKey: 'about', productId: null };
  if (pathname.startsWith('/contact')) return { pageKey: 'contact', productId: null };
  return { pageKey: 'other', productId: null };
}

export default function SiteAnalyticsTracker() {
  const { pathname } = useLocation();
  const { recordPageVisit } = useStore();
  const lastTrackedRef = useRef({ path: '', timeMs: 0 });

  useEffect(() => {
    // Do not count stall owner visiting /admin as customer traffic
    if (pathname.startsWith('/admin')) return;

    const now = Date.now();
    // Guard against React StrictMode double-invoking the same route immediately
    if (
      lastTrackedRef.current.path === pathname &&
      now - lastTrackedRef.current.timeMs < 1500
    ) {
      return;
    }
    lastTrackedRef.current = { path: pathname, timeMs: now };

    let isNewVisitor = false;
    let isNewSession = false;

    try {
      if (!window.localStorage.getItem(VISITOR_SEEN_KEY)) {
        window.localStorage.setItem(VISITOR_SEEN_KEY, String(now));
        isNewVisitor = true;
      }
    } catch {
      // Ignore storage errors
    }

    try {
      if (!window.sessionStorage.getItem(SESSION_SEEN_KEY)) {
        window.sessionStorage.setItem(SESSION_SEEN_KEY, String(now));
        isNewSession = true;
      }
    } catch {
      // Ignore storage errors
    }

    const visitorId = getOrCreateVisitorId();
    const device = detectDeviceType();
    const { pageKey, productId } = resolvePageInfo(pathname);
    recordPageVisit({ pageKey, productId, isNewVisitor, isNewSession, visitorId, device });
  }, [pathname, recordPageVisit]);

  return null;
}
