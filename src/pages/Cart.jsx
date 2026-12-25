import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ShieldCheck, ShoppingBag } from 'lucide-react';
import CartItem from '../components/CartItem';
import ShowcaseNoticeCard from '../components/ShowcaseNoticeCard';
import { useCart } from '../context/CartContext';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../data/products';

export default function Cart() {
  const navigate = useNavigate();
  const {
    items,
    totalItems,
    subtotal,
    packagingFee,
    totalBeforeDelivery,
    storageError,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { isLoggedIn, openLoginModal } = useCustomerAuth();
  const { isStallOpen, closedMessage, summaryHours, isProductSoldOut, isOrderingActive } =
    useStore();

  const handleProceedToCheckout = () => {
    if (!isLoggedIn) {
      openLoginModal({
        onSuccess: () => navigate('/checkout'),
      });
      return;
    }
    navigate('/checkout');
  };

  if (!isOrderingActive) {
    return <ShowcaseNoticeCard title="Cart &amp; Online Ordering Are Paused" />;
  }

  const isEmpty = items.length === 0;
  const hasSoldOutItems = items.some(
    (item) => !item.productId?.startsWith('custom-') && isProductSoldOut(item.productId)
  );
  const checkoutBlocked = isEmpty || hasSoldOutItems || !isStallOpen;

  return (
    <section className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-section-lg">
      {/* Page Header & Step Indicator */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">
            Step 1 of 2 · Review Your Bowls
          </span>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
            Your Shopping Cart
          </h1>
        </div>

        <Link
          to="/menu"
          className="inline-flex items-center justify-center gap-2 bg-surface-container text-primary border border-primary px-5 py-2.5 rounded-full font-body transition-colors duration-state-change ease-state-change hover:bg-primary-container self-start md:self-auto"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span className="text-label-lg whitespace-nowrap">Continue Shopping</span>
        </Link>
      </div>

      {!isStallOpen && (
        <div
          role="alert"
          className="mb-gutter-lg bg-accent-container/60 border border-accent text-on-accent-container rounded-lg px-4 py-3 font-body text-body-sm"
        >
          <strong>Stall Closed:</strong> {closedMessage} ({summaryHours})
        </div>
      )}

      {hasSoldOutItems && (
        <div
          role="alert"
          className="mb-gutter-lg bg-error/10 border border-error text-error rounded-lg px-4 py-3 font-body text-body-sm"
        >
          One or more items in your cart are now completed/sold out for today. Please remove them to continue.
        </div>
      )}

      {storageError && (
        <div
          role="alert"
          className="mb-gutter-lg bg-error/10 border border-error text-error rounded-lg px-4 py-3 font-body text-body-sm"
        >
          {storageError}
        </div>
      )}

      {/* Cart Layout: Items (Left 8 cols) + Summary (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-start gap-gutter-xl">
        {isEmpty ? (
          <div className="lg:col-span-8 bg-surface-container rounded-xl border border-outline-variant p-8 text-center flex flex-col items-center gap-gutter-md">
            <span
              className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-surface-container-low text-primary"
              aria-hidden="true"
            >
              <ShoppingBag className="w-7 h-7" />
            </span>
            <h2 className="font-headline text-headline-sm text-primary">
              Your cart is empty
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose">
              Explore our freshly prepared protein oats, overnight oats, and fruit bowls to start your order.
            </p>
            <Link
              to="/menu"
              className="inline-flex items-center justify-center bg-accent text-on-accent px-6 py-3 rounded-full font-body text-label-lg hover:opacity-95"
            >
              Explore Menu
            </Link>
          </div>
        ) : (
          <div className="lg:col-span-8 flex flex-col gap-gutter-md">
            {items.map((item) => (
              <CartItem
                key={item.cartItemId}
                item={item}
                isSoldOut={!item.productId?.startsWith('custom-') && isProductSoldOut(item.productId)}
                onUpdateQuantity={updateQuantity}
                onRemove={removeItem}
              />
            ))}
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={clearCart}
                className="font-label text-label-md text-on-surface-variant hover:text-error transition-colors"
              >
                Clear All Items
              </button>
            </div>
          </div>
        )}

        {/* Order Summary Card */}
        <aside className="lg:col-span-4 bg-surface-container rounded-xl border border-outline-variant p-6 shadow-sm flex flex-col gap-gutter-md lg:sticky lg:top-24">
          <h2 className="font-headline text-headline-sm text-primary pb-gutter-sm border-b border-outline-variant">
            Order Summary
          </h2>

          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-body text-body-md text-on-surface-variant">
                Subtotal ({totalItems} {totalItems === 1 ? 'item' : 'items'})
              </span>
              <span className="font-mono text-mono-md text-on-surface tabular-nums">
                {formatPrice(subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-body text-body-md text-on-surface-variant">
                Eco-Packaging &amp; Prep
              </span>
              <span className="font-mono text-mono-md text-primary tabular-nums">
                {packagingFee === 0 ? 'FREE (₹0)' : formatPrice(packagingFee)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-body text-body-sm text-on-surface-variant">
                Delivery Fee (within 2 km, if selected)
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                Calculated next
              </span>
            </div>
          </div>

          <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between gap-2">
            <span className="font-title text-title-lg text-primary">Total Amount</span>
            <span className="font-mono text-headline-sm text-primary tabular-nums">
              {formatPrice(totalBeforeDelivery)}
            </span>
          </div>

          <div className="bg-surface-container-low rounded-md p-3.5 border border-outline-variant flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
              Choose <strong>Pay Online (UPI / QR)</strong> or <strong>Pay on Delivery</strong> at checkout and track live status in <strong>Your Orders</strong>.
            </p>
          </div>

          {checkoutBlocked ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="w-full inline-flex items-center justify-center gap-2 bg-accent text-on-accent px-6 py-3.5 rounded-full font-body opacity-40 cursor-not-allowed"
            >
              <span className="text-label-lg">
                {!isStallOpen
                  ? 'Stall Currently Closed'
                  : hasSoldOutItems
                    ? 'Remove Sold-Out Items'
                    : 'Proceed to Checkout'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleProceedToCheckout}
              className="w-full inline-flex items-center justify-center gap-2 bg-accent text-on-accent px-6 py-3.5 rounded-full font-body transition-transform duration-state-change ease-state-change hover:opacity-95 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="text-label-lg">
                {isLoggedIn ? 'Proceed to Checkout' : 'Login & Checkout'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </aside>
      </div>
    </section>
  );
}
