import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BellRing,
  Lock,
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { useOrders } from '../context/OrderContext';
import { useStore } from '../context/StoreContext';
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
} from '../utils/notifications';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/menu', label: 'Menu', end: false },
  { to: '/orders', label: 'Orders', end: false },
  { to: '/about', label: 'About Us', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [browserPerm, setBrowserPerm] = useState(getBrowserNotificationPermission);
  const notifDropdownRef = useRef(null);
  const userMenuRef = useRef(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { totalItems } = useCart();
  const { customer, isLoggedIn, openLoginModal, logoutCustomer } = useCustomerAuth();
  const {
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
  } = useOrders();
  const { isOrderingActive, isAdminUnlocked, lockAdmin, brandProfile } = useStore();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleNotifDrawer = () => {
    setNotifOpen((prev) => {
      const next = !prev;
      if (next && unreadCustomerNotifCount > 0) {
        markAllCustomerNotifsRead();
      }
      return next;
    });
  };

  const handleEnableBrowserAlerts = async () => {
    const result = await requestBrowserNotificationPermission();
    setBrowserPerm(result);
  };

  const isAdminDashboard = pathname.startsWith('/admin') && isAdminUnlocked;
  const visibleNavLinks = NAV_LINKS;

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleExitToStorefront = (e) => {
    e.preventDefault();
    if (
      window.confirm(
        'Are you sure you want to leave the Stall Owner Dashboard and go to the customer storefront?'
      )
    ) {
      navigate('/');
    }
  };

  const handleLockDashboard = () => {
    if (
      window.confirm(
        'Are you sure you want to lock & log out of the Stall Owner Dashboard?'
      )
    ) {
      lockAdmin();
    }
  };

  if (isAdminDashboard) {
    return (
      <header className="sticky top-0 z-40 bg-primary text-on-primary border-b border-primary-container/25 shadow-sm">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm shrink-0">
            <span
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-accent text-on-accent shrink-0"
              aria-hidden="true"
            >
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-title-md text-on-primary tracking-tight whitespace-nowrap">
                {brandProfile.brandName} · Owner Dashboard
              </span>
              <span className="font-label text-[11px] text-primary-container uppercase tracking-wider">
                Customer navigation locked to prevent accidental exits
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href="#live-orders"
              aria-label="Jump to live incoming orders"
              className={`relative inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors ${
                pendingOrdersCount + reportedPaymentsCount > 0
                  ? 'bg-accent text-on-accent border-accent blink-cta-ring'
                  : 'bg-white/10 text-on-primary border-white/25 hover:bg-white/20'
              }`}
            >
              {pendingOrdersCount + reportedPaymentsCount > 0 ? (
                <BellRing className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Bell className="w-4 h-4" aria-hidden="true" />
              )}
              {pendingOrdersCount + reportedPaymentsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-error text-white font-mono text-[10px] font-bold flex items-center justify-center">
                  {pendingOrdersCount + reportedPaymentsCount}
                </span>
              )}
            </a>
            <button
              type="button"
              onClick={handleExitToStorefront}
              className="inline-flex items-center gap-1.5 bg-surface text-primary px-4 py-2 rounded-full font-label text-label-sm hover:opacity-95"
            >
              <Store className="w-4 h-4" aria-hidden="true" />
              <span>Customer Site</span>
            </button>
            <button
              type="button"
              onClick={handleLockDashboard}
              className="inline-flex items-center gap-1.5 bg-accent text-on-accent px-4 py-2 rounded-full font-label text-label-sm font-bold hover:opacity-95"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Lock / Logout</span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
        {/* Brand Logo */}
        <Link
          to="/"
          onClick={closeMobileMenu}
          className="flex items-center gap-gutter-sm shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-sm"
        >
          <span
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-on-primary shrink-0 overflow-hidden"
            aria-hidden="true"
          >
            {brandProfile.logoUrl ? (
              <img
                src={brandProfile.logoUrl}
                alt={brandProfile.brandName}
                className="w-full h-full object-cover"
              />
            ) : (
              <svg
                className="w-6 h-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 12h16a8 8 0 0 1-16 0Z" />
                <path d="M7 9c0-2 2-3 5-3s5 1 5 3" />
                <path d="M12 3v3" />
              </svg>
            )}
          </span>
          <span className="flex flex-col">
            <span className="font-headline text-title-lg text-primary tracking-tight whitespace-nowrap">
              {brandProfile.brandName}
            </span>
            <span className="hidden sm:block font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
              {brandProfile.tagline}
            </span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-gutter-xl">
          {visibleNavLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `font-label text-label-lg transition-colors duration-state-change ${
                  isActive
                    ? 'text-primary border-b-2 border-accent pb-0.5'
                    : 'text-on-surface hover:text-primary'
                }`
              }
            >
              {link.label}
              {link.to === '/orders' && activeMyOrdersCount > 0 && (
                <span className="ml-1.5 inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-accent text-on-accent text-label-sm tabular-nums">
                  {activeMyOrdersCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Header Actions */}
        <div className="flex items-center gap-gutter-sm shrink-0">
          {/* Small Customer Notification Bell Icon & Live Dropdown */}
          <div className="relative" ref={notifDropdownRef}>
            <button
              type="button"
              onClick={handleToggleNotifDrawer}
              aria-label={`Order notifications${
                unreadCustomerNotifCount > 0 ? ` (${unreadCustomerNotifCount} unread)` : ''
              }`}
              aria-expanded={notifOpen}
              className={`relative inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors ${
                unreadCustomerNotifCount > 0 || unpaidAcceptedOnlineOrders.length > 0
                  ? 'bg-accent-container text-primary border-accent blink-cta-ring'
                  : 'bg-surface-container text-primary border-outline-variant hover:border-primary'
              }`}
            >
              {unreadCustomerNotifCount > 0 || unpaidAcceptedOnlineOrders.length > 0 ? (
                <BellRing className="w-4 h-4 text-accent" aria-hidden="true" />
              ) : (
                <Bell className="w-4 h-4" aria-hidden="true" />
              )}
              {(unreadCustomerNotifCount > 0 || unpaidAcceptedOnlineOrders.length > 0) && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-accent text-on-accent font-mono text-[11px] font-bold flex items-center justify-center tabular-nums">
                  {Math.max(unreadCustomerNotifCount, unpaidAcceptedOnlineOrders.length)}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                role="dialog"
                aria-label="Order Notifications"
                className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-surface-container rounded-2xl border border-outline-variant shadow-xl z-50 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between gap-2 bg-surface-container-low">
                  <span className="font-title text-title-md text-primary font-bold">
                    Order Alerts
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleCustomerSound}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-[11px] border ${
                        customerSoundEnabled
                          ? 'bg-primary-container border-primary/40 text-primary'
                          : 'bg-surface-container border-outline-variant text-on-surface-variant'
                      }`}
                    >
                      {customerSoundEnabled ? (
                        <Volume2 className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <VolumeX className="w-3 h-3" aria-hidden="true" />
                      )}
                      <span>{customerSoundEnabled ? 'Sound On' : 'Muted'}</span>
                    </button>
                    {customerNotifications.length > 0 && (
                      <button
                        type="button"
                        onClick={clearCustomerNotifs}
                        className="font-label text-[11px] text-on-surface-variant hover:text-error px-1.5"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {browserPerm === 'default' && (
                  <div className="px-4 py-2 bg-accent-container/40 border-b border-outline-variant flex items-center justify-between gap-2">
                    <span className="font-body text-[11px] text-on-accent-container">
                      Get phone/tab popup when order is ready?
                    </span>
                    <button
                      type="button"
                      onClick={handleEnableBrowserAlerts}
                      className="px-2.5 py-1 rounded-full bg-accent text-on-accent font-label text-[11px] font-bold shrink-0"
                    >
                      Enable
                    </button>
                  </div>
                )}

                <div className="max-h-72 overflow-y-auto divide-y divide-outline-variant">
                  {customerNotifications.length === 0 ? (
                    <p className="p-4 text-center font-body text-body-sm text-on-surface-variant">
                      No alerts yet. We&apos;ll chime &amp; notify you here as soon as your order is accepted or ready!
                    </p>
                  ) : (
                    customerNotifications.map((item) => (
                      <Link
                        key={item.id}
                        to={item.actionUrl || '/orders'}
                        onClick={() => setNotifOpen(false)}
                        className="block px-4 py-3 hover:bg-surface-container-low transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-label text-label-sm font-bold ${
                              item.kind === 'ready'
                                ? 'text-accent'
                                : item.kind === 'cancelled'
                                  ? 'text-error'
                                  : 'text-primary'
                            }`}
                          >
                            {item.title}
                          </span>
                          <span className="font-mono text-[10px] text-on-surface-variant shrink-0">
                            {new Date(item.createdAtMs).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="font-body text-label-sm text-on-surface-variant mt-0.5">
                          {item.message}
                        </p>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {isOrderingActive ? (
            <>
              <Link
                to="/cart"
                onClick={closeMobileMenu}
                aria-label={`Shopping cart with ${totalItems} items`}
                className="inline-flex items-center justify-center gap-2 bg-surface-container text-primary border border-outline-variant hover:border-primary px-3.5 sm:px-4 py-2 rounded-full font-body shrink-0 transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <ShoppingBag className="w-4 h-4 text-primary" aria-hidden="true" />
                <span className="hidden sm:inline text-label-lg">Cart</span>
                <span
                  role="status"
                  className={`inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full tabular-nums text-label-md ${
                    totalItems > 0
                      ? 'bg-accent text-on-accent'
                      : 'bg-surface-container-high text-on-surface-variant'
                  }`}
                >
                  {totalItems}
                </span>
              </Link>

              <Link
                to="/menu"
                onClick={closeMobileMenu}
                className="hidden sm:inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-5 py-2.5 rounded-full font-body shrink-0 transition-transform duration-state-change ease-state-change hover:opacity-95 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="text-label-lg whitespace-nowrap">Order Now</span>
              </Link>
            </>
          ) : (
            <Link
              to="/contact"
              onClick={closeMobileMenu}
              className="hidden sm:inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-5 py-2.5 rounded-full font-body shrink-0 transition-transform duration-state-change ease-state-change hover:opacity-95 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="text-label-lg whitespace-nowrap">Visit Stall</span>
            </Link>
          )}

          {/* Small Customer Login / Profile Button */}
          <div className="relative hidden sm:block" ref={userMenuRef}>
            {isLoggedIn ? (
              <>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary-container text-primary border border-primary/25 font-label text-label-sm font-semibold hover:opacity-90 shrink-0"
                >
                  <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="max-w-[96px] truncate">
                    {customer.name.split(' ')[0]}
                  </span>
                </button>
                {userMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-56 bg-surface-container rounded-2xl border border-outline-variant shadow-xl z-50 p-3 flex flex-col gap-2"
                  >
                    <div className="pb-2 border-b border-outline-variant flex flex-col">
                      <span className="font-title text-body-sm font-bold text-primary truncate">
                        {customer.name}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface-variant">
                        +91 {customer.phone}
                      </span>
                    </div>
                    <Link
                      to="/orders"
                      onClick={() => setUserMenuOpen(false)}
                      className="px-3 py-1.5 rounded-lg hover:bg-surface-container-low font-label text-label-sm text-on-surface"
                    >
                      My Orders
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        logoutCustomer();
                        setUserMenuOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-error/10 font-label text-label-sm text-error text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => openLoginModal()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container text-primary border border-outline-variant hover:border-primary font-label text-label-sm font-semibold shrink-0"
              >
                <User className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Login</span>
              </button>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            id="mobile-menu-btn"
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container border border-outline-variant text-primary transition-colors duration-state-change ease-state-change hover:bg-primary hover:text-on-primary"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav"
          className="md:hidden border-t border-outline-variant bg-surface-container-low px-page-margin py-gutter-md"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-gutter-md">
            {visibleNavLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={closeMobileMenu}
                className={({ isActive }) =>
                  `font-label text-label-lg py-1 ${
                    isActive ? 'text-primary font-bold' : 'text-on-surface'
                  }`
                }
              >
                {link.label}
                {link.to === '/orders' && activeMyOrdersCount > 0 && (
                  <span className="ml-2 inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-accent text-on-accent text-label-sm tabular-nums">
                    {activeMyOrdersCount}
                  </span>
                )}
              </NavLink>
            ))}
            {/* Mobile Login / Profile */}
            <div className="pt-2 border-t border-outline-variant">
              {isLoggedIn ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-body-sm font-bold text-primary truncate">
                      {customer.name}
                    </span>
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      +91 {customer.phone}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logoutCustomer();
                      closeMobileMenu();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-error/40 text-error font-label text-label-sm"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Log Out</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    closeMobileMenu();
                    openLoginModal();
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-surface-container text-primary border border-primary/40 px-4 py-2.5 rounded-full font-label text-label-md font-semibold"
                >
                  <User className="w-4 h-4" aria-hidden="true" />
                  <span>Login with Mobile OTP</span>
                </button>
              )}
            </div>
            {isOrderingActive ? (
              <div className="pt-2 border-t border-outline-variant flex items-center gap-gutter-sm">
                <Link
                  to="/menu"
                  onClick={closeMobileMenu}
                  className="flex-1 inline-flex items-center justify-center bg-primary text-on-primary px-5 py-2.5 rounded-full text-label-lg"
                >
                  Order Now
                </Link>
                <Link
                  to="/cart"
                  onClick={closeMobileMenu}
                  className="flex-1 inline-flex items-center justify-center bg-accent text-on-accent px-5 py-2.5 rounded-full text-label-lg"
                >
                  View Cart ({totalItems})
                </Link>
              </div>
            ) : (
              <div className="pt-2 border-t border-outline-variant flex items-center gap-gutter-sm">
                <Link
                  to="/menu"
                  onClick={closeMobileMenu}
                  className="flex-1 inline-flex items-center justify-center bg-primary text-on-primary px-5 py-2.5 rounded-full text-label-lg"
                >
                  Explore Menu
                </Link>
                <Link
                  to="/contact"
                  onClick={closeMobileMenu}
                  className="flex-1 inline-flex items-center justify-center bg-accent text-on-accent px-5 py-2.5 rounded-full text-label-lg"
                >
                  Visit Stall
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
