import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { BellRing, CheckCircle2, X } from 'lucide-react';
import CustomerHistoryNav from './components/CustomerHistoryNav';
import CustomerLoginModal from './components/CustomerLoginModal';
import Navbar from './components/Navbar';
import SiteAnalyticsTracker from './components/SiteAnalyticsTracker';
import Footer from './components/Footer';
import { CartProvider, useCart } from './context/CartContext';
import { CustomerAuthProvider } from './context/CustomerAuthContext';
import { OrderProvider, useOrders } from './context/OrderContext';
import { ReviewProvider } from './context/ReviewContext';
import { StoreProvider, useStore } from './context/StoreContext';
import Home from './pages/Home';
import Menu from './pages/Menu';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import About from './pages/About';
import Contact from './pages/Contact';
import Admin from './pages/Admin';
import Pay from './pages/Pay';

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function GlobalToast() {
  const { toastMessage, dismissToast } = useCart();
  const { isOrderingActive } = useStore();

  if (!toastMessage || !isOrderingActive) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-6 z-50 bg-primary text-on-primary px-5 py-3.5 rounded-full shadow-lg flex items-center gap-gutter-sm max-w-[calc(100vw-3rem)]"
    >
      <CheckCircle2 className="w-5 h-5 text-accent shrink-0" aria-hidden="true" />
      <span className="font-label text-label-md sm:text-label-lg truncate">
        {toastMessage}
      </span>
      <Link
        to="/cart"
        className="ml-1 font-label text-label-md text-accent hover:underline whitespace-nowrap"
      >
        View Cart
      </Link>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="ml-1 text-primary-container hover:text-on-primary"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function NotFoundPage() {
  return (
    <section className="max-w-7xl mx-auto px-page-margin py-section-lg">
      <div className="bg-surface-container rounded-xl border border-outline-variant p-8 sm:p-12 text-center flex flex-col items-center gap-gutter-md">
        <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
          Page Not Found
        </h1>
        <p className="font-body text-body-md text-on-surface-variant max-w-prose">
          The page you&apos;re looking for doesn&apos;t exist. Head back home or browse our freshly prepared bowls.
        </p>
        <div className="flex flex-wrap gap-gutter-md">
          <Link
            to="/"
            className="inline-flex items-center justify-center bg-primary text-on-primary px-6 py-3 rounded-full font-label text-label-lg hover:opacity-95"
          >
            Go Home
          </Link>
          <Link
            to="/menu"
            className="inline-flex items-center justify-center bg-accent text-on-accent px-6 py-3 rounded-full font-label text-label-lg hover:opacity-95"
          >
            Explore Menu
          </Link>
        </div>
      </div>
    </section>
  );
}

function UnpaidOnlineOrderBar() {
  const { pathname } = useLocation();
  const { unpaidAcceptedOnlineOrders } = useOrders();

  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/pay') ||
    unpaidAcceptedOnlineOrders.length === 0
  ) {
    return null;
  }

  const nextOrder = unpaidAcceptedOnlineOrders[0];
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="sticky top-[73px] z-30 bg-accent text-on-accent border-b-2 border-white/40 shadow-md"
    >
      <div className="max-w-7xl mx-auto px-page-margin py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <BellRing className="w-4 h-4 shrink-0 animate-bounce" aria-hidden="true" />
          <span className="font-body text-body-sm font-semibold truncate">
            Stall accepted #{nextOrder.orderId} (₹{nextOrder.total}) &amp; is waiting for your UPI payment!
          </span>
        </div>
        <Link
          to={`/pay?order=${encodeURIComponent(nextOrder.orderId)}&amount=${encodeURIComponent(
            nextOrder.total
          )}`}
          className="inline-flex items-center gap-1.5 bg-surface text-primary px-4 py-1.5 rounded-full font-label text-label-sm font-bold blink-cta-ring shrink-0 hover:opacity-95"
        >
          <span>Pay ₹{nextOrder.total} Online Now →</span>
        </Link>
      </div>
    </div>
  );
}

function CustomerOrderAlertToast() {
  const { pathname } = useLocation();
  const { activeAlertToast, dismissAlertToast } = useOrders();

  if (!activeAlertToast || pathname.startsWith('/admin')) return null;

  const isReady = activeAlertToast.kind === 'ready';
  const isCancelled = activeAlertToast.kind === 'cancelled';

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`fixed top-20 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border-2 p-4 shadow-xl flex items-start gap-3 ${
        isReady
          ? 'bg-accent text-on-accent border-white/60 blink-cta-ring'
          : isCancelled
            ? 'bg-error text-white border-white/50'
            : 'bg-primary text-on-primary border-primary-container/50'
      }`}
    >
      <BellRing className="w-5 h-5 shrink-0 mt-0.5 animate-bounce" aria-hidden="true" />
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <span className="font-title text-title-md font-bold leading-snug">
          {activeAlertToast.title}
        </span>
        <span className="font-body text-label-sm opacity-95">
          {activeAlertToast.message}
        </span>
        <Link
          to={activeAlertToast.actionUrl || '/orders'}
          onClick={dismissAlertToast}
          className="mt-1 inline-flex items-center self-start px-3 py-1 rounded-full bg-surface text-primary font-label text-[11px] font-bold hover:opacity-95"
        >
          {activeAlertToast.kind === 'pay_online' ? 'Pay Online Now →' : 'View Order →'}
        </Link>
      </div>
      <button
        type="button"
        onClick={dismissAlertToast}
        aria-label="Close alert"
        className="opacity-85 hover:opacity-100 shrink-0"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function AppShellFooter() {
  const { pathname } = useLocation();
  const { isAdminUnlocked } = useStore();
  if (pathname.startsWith('/admin') && isAdminUnlocked) return null;
  return <Footer />;
}

export default function App() {
  return (
    <StoreProvider>
      <CustomerAuthProvider>
        <ReviewProvider>
          <OrderProvider>
            <CartProvider>
              <BrowserRouter>
                <ScrollToTop />
                <SiteAnalyticsTracker />
                <div className="min-h-screen flex flex-col bg-surface text-on-surface">
                  <Navbar />
                  <UnpaidOnlineOrderBar />
                  <CustomerHistoryNav />
                  <main className="flex-1">
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/menu" element={<Menu />} />
                      <Route path="/product/:id" element={<ProductDetails />} />
                      <Route path="/cart" element={<Cart />} />
                      <Route path="/checkout" element={<Checkout />} />
                      <Route path="/orders" element={<Orders />} />
                      <Route path="/about" element={<About />} />
                      <Route path="/contact" element={<Contact />} />
                      <Route path="/pay" element={<Pay />} />
                      <Route path="/admin" element={<Admin />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </main>
                  <AppShellFooter />
                  <GlobalToast />
                  <CustomerOrderAlertToast />
                  <CustomerLoginModal />
                </div>
              </BrowserRouter>
            </CartProvider>
          </OrderProvider>
        </ReviewProvider>
      </CustomerAuthProvider>
    </StoreProvider>
  );
}
