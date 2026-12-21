import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';

function getPageLabel(pathname) {
  if (pathname === '/') return 'Home';
  if (pathname.startsWith('/menu')) return 'Menu';
  if (pathname.startsWith('/product/')) return 'Item Details';
  if (pathname.startsWith('/cart')) return 'Cart';
  if (pathname.startsWith('/checkout')) return 'Checkout';
  if (pathname.startsWith('/orders')) return 'Your Orders';
  if (pathname.startsWith('/pay')) return 'Online Payment';
  if (pathname.startsWith('/about')) return 'About Us';
  if (pathname.startsWith('/contact')) return 'Contact & Map';
  if (pathname.startsWith('/admin')) return 'Admin';
  return 'Page';
}

export default function CustomerHistoryNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const { isAdminUnlocked, isOrderingActive } = useStore();
  const { totalItems } = useCart();

  const initialEntry = {
    key: location.key || 'initial',
    path: `${location.pathname}${location.search}`,
    label: getPageLabel(location.pathname),
  };

  const trackerRef = useRef({
    entries: [initialEntry],
    index: 0,
  });

  const [navState, setNavState] = useState({
    canGoBack: false,
    canGoForward: false,
    prevLabel: '',
    nextLabel: '',
    currentLabel: initialEntry.label,
  });

  useEffect(() => {
    const currentKey = location.key || `${location.pathname}${location.search}`;
    const currentPath = `${location.pathname}${location.search}`;
    const currentLabel = getPageLabel(location.pathname);
    const state = trackerRef.current;

    if (navigationType === 'PUSH') {
      const last = state.entries[state.index];
      if (!last || last.key !== currentKey) {
        const sliced = state.entries.slice(0, state.index + 1);
        sliced.push({ key: currentKey, path: currentPath, label: currentLabel });
        state.entries = sliced;
        state.index = sliced.length - 1;
      }
    } else if (navigationType === 'REPLACE') {
      state.entries[state.index] = {
        key: currentKey,
        path: currentPath,
        label: currentLabel,
      };
    } else if (navigationType === 'POP') {
      const matchedIdx = state.entries.findIndex((entry) => entry.key === currentKey);
      if (matchedIdx >= 0) {
        state.index = matchedIdx;
      } else {
        // Fallback when user landed mid-session or browser restored history
        const pathIdx = state.entries.findIndex((entry) => entry.path === currentPath);
        if (pathIdx >= 0) {
          state.index = pathIdx;
        }
      }
    }

    setNavState({
      canGoBack: state.index > 0,
      canGoForward: state.index < state.entries.length - 1,
      prevLabel: state.index > 0 ? state.entries[state.index - 1].label : '',
      nextLabel:
        state.index < state.entries.length - 1
          ? state.entries[state.index + 1].label
          : '',
      currentLabel,
    });
  }, [location.key, location.pathname, location.search, navigationType]);

  // Never show customer navigation controls inside the locked Owner Dashboard
  if (location.pathname.startsWith('/admin') && isAdminUnlocked) {
    return null;
  }

  // Keep fresh initial Home landing super clean until the user navigates
  if (!navState.canGoBack && !navState.canGoForward && location.pathname === '/') {
    return null;
  }

  const nextActionPill =
    isOrderingActive && totalItems > 0 && !location.pathname.startsWith('/cart') && !location.pathname.startsWith('/checkout')
      ? { to: '/cart', label: `Go to Cart (${totalItems})` }
      : location.pathname === '/cart' && isOrderingActive && totalItems > 0
        ? { to: '/checkout', label: 'Proceed to Checkout' }
        : null;

  return (
    <div className="bg-surface-container-low/80 border-b border-outline-variant/70">
      <div className="max-w-7xl mx-auto px-page-margin py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={!navState.canGoBack}
            aria-label={
              navState.canGoBack
                ? `Go back to ${navState.prevLabel}`
                : 'No previous page'
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm border transition-colors ${
              navState.canGoBack
                ? 'bg-surface-container border-outline-variant text-primary hover:border-primary'
                : 'bg-surface-container/50 border-outline-variant/50 text-on-surface-variant/40 cursor-not-allowed'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{navState.canGoBack ? `Back · ${navState.prevLabel}` : 'Back'}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(1)}
            disabled={!navState.canGoForward}
            aria-label={
              navState.canGoForward
                ? `Go forward to ${navState.nextLabel}`
                : 'No forward page'
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm border transition-colors ${
              navState.canGoForward
                ? 'bg-surface-container border-primary/50 text-primary hover:bg-primary-container'
                : 'bg-surface-container/50 border-outline-variant/50 text-on-surface-variant/40 cursor-not-allowed'
            }`}
          >
            <span>
              {navState.canGoForward ? `Forward · ${navState.nextLabel}` : 'Forward'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline font-label text-[11px] text-on-surface-variant">
            Viewing: <strong className="text-primary">{navState.currentLabel}</strong>
          </span>
          {nextActionPill && (
            <Link
              to={nextActionPill.to}
              className="inline-flex items-center gap-1.5 bg-accent text-on-accent px-3 py-1 rounded-full font-label text-[11px] font-bold hover:opacity-95"
            >
              <ShoppingBag className="w-3 h-3" aria-hidden="true" />
              <span>{nextActionPill.label} →</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
