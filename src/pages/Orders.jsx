import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BellRing,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Navigation,
  PackageCheck,
  QrCode,
  RotateCcw,
  Search,
  ShoppingBag,
  Store,
  Truck,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useOrders } from '../context/OrderContext';
import { useStore } from '../context/StoreContext';
import {
  STORE_CONFIG,
  formatPrice,
  getGoogleMapsDirectionsUrl,
} from '../data/products';

const STATUS_STEPS = [
  { key: 'pending', label: 'Order Received', short: 'Received' },
  { key: 'accepted', label: 'Accepted & Preparing', short: 'Preparing' },
  { key: 'ready', label: 'Ready / Delivering', short: 'Ready' },
  { key: 'completed', label: 'Completed', short: 'Done' },
];

function getStepIndex(status) {
  const idx = STATUS_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

export default function Orders() {
  const [searchParams] = useSearchParams();
  const newlyPlacedId = searchParams.get('new');
  const navigate = useNavigate();

  const {
    myOrders,
    myPhone,
    setMyPhone,
    ordersLoading,
    getOrdersByPhone,
    customerSoundEnabled,
    toggleCustomerSound,
    unpaidAcceptedOnlineOrders,
  } = useOrders();
  const { addItem } = useCart();
  const {
    isOrderingActive,
    closedReason,
    closedMessage,
    formattedHoursRange,
    stallLocation,
    brandProfile,
    identifyVisitor,
  } = useStore();

  const [phoneSearch, setPhoneSearch] = useState(myPhone || '');
  const [phoneError, setPhoneError] = useState('');
  const [searchedPhone, setSearchedPhone] = useState('');

  const displayedOrders = searchedPhone ? getOrdersByPhone(searchedPhone) : myOrders;
  const newlyPlacedOrder = newlyPlacedId
    ? displayedOrders.find((o) => o.orderId === newlyPlacedId) ||
      myOrders.find((o) => o.orderId === newlyPlacedId)
    : null;
  const showPlacedBanner = Boolean(
    newlyPlacedId && (!newlyPlacedOrder || newlyPlacedOrder.status === 'pending')
  );
  const newlyIsDelivery = newlyPlacedOrder?.orderType === 'Delivery';
  const newlyIsOnline = newlyPlacedOrder?.paymentMode === 'online';

  const activeOrdersList = displayedOrders.filter(
    (o) => o.status !== 'completed' && o.status !== 'cancelled'
  );
  const pastOrdersList = displayedOrders.filter(
    (o) => o.status === 'completed' || o.status === 'cancelled'
  );
  const lastCompletedOrCancelledId = pastOrdersList[0]?.orderId || null;

  const handlePhoneLookup = (event) => {
    event.preventDefault();
    const digits = phoneSearch.replace(/\D/g, '');
    if (digits.length !== 10) {
      setPhoneError('Enter a valid 10-digit mobile number to look up orders.');
      return;
    }
    setPhoneError('');
    setMyPhone(digits);
    setSearchedPhone(digits);
    identifyVisitor?.({ phone: digits });
  };

  const handleResetLookup = () => {
    setSearchedPhone('');
    setPhoneError('');
  };

  const handleReorder = (order) => {
    if (!Array.isArray(order.items)) return;
    order.items.forEach((item) => {
      addItem(item, item.quantity || 1);
    });
    navigate('/cart');
  };

  return (
    <section className="max-w-5xl mx-auto px-page-margin py-section-sm lg:py-section-lg flex flex-col gap-gutter-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">
            Live Order Tracking · OAT STACK
          </span>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
            Your Orders
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Track live preparation updates directly from our stall at {stallLocation.stallName}.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={toggleCustomerSound}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-label text-label-sm border whitespace-nowrap shrink-0 transition-colors ${
              customerSoundEnabled
                ? 'bg-primary-container border-primary/40 text-primary'
                : 'bg-surface-container border-outline-variant text-on-surface-variant'
            }`}
          >
            {customerSoundEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{customerSoundEnabled ? 'Alert Sounds On' : 'Muted'}</span>
          </button>

          <Link
            to="/menu"
            className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-5 py-2.5 rounded-full font-label text-label-md whitespace-nowrap shrink-0 hover:opacity-95"
          >
            <ShoppingBag className="w-4 h-4 text-accent" aria-hidden="true" />
            <span>{isOrderingActive ? 'Order More' : 'View Menu'}</span>
          </Link>
        </div>
      </div>

      {/* Urgent Payment Required Alert when Stall is Waiting for Online Payment */}
      {unpaidAcceptedOnlineOrders.length > 0 && (
        <div
          role="alert"
          aria-live="assertive"
          className="bg-accent text-on-accent rounded-2xl border-2 border-accent p-5 shadow-md flex flex-wrap items-center justify-between gap-3 blink-cta-ring"
        >
          <div className="flex items-start gap-3">
            <BellRing className="w-6 h-6 shrink-0 mt-0.5 animate-bounce" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <strong className="font-title text-title-lg font-bold">
                Payment Pending · Stall Is Waiting for Your Online Payment!
              </strong>
              <span className="font-body text-body-sm opacity-95">
                Order #{unpaidAcceptedOnlineOrders[0].orderId} ({formatPrice(unpaidAcceptedOnlineOrders[0].total)}) was accepted. Pay via UPI now so your bowl isn&apos;t delayed (sound reminder every 25s until paid).
              </span>
            </div>
          </div>
          <Link
            to={`/pay?order=${encodeURIComponent(
              unpaidAcceptedOnlineOrders[0].orderId
            )}&amount=${encodeURIComponent(unpaidAcceptedOnlineOrders[0].total)}`}
            className="inline-flex items-center gap-2 bg-surface text-primary px-5 py-2.5 rounded-full font-label text-label-md font-bold hover:opacity-95 shrink-0"
          >
            <QrCode className="w-4 h-4 text-accent" aria-hidden="true" />
            <span>Pay {formatPrice(unpaidAcceptedOnlineOrders[0].total)} Now →</span>
          </Link>
        </div>
      )}

      {/* Closed / Outside Hours / Offline Showcase Notice for Returning Customers */}
      {!isOrderingActive && (
        <div
          role="status"
          className={`rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3 font-body text-body-sm border ${
            closedReason === 'manual'
              ? 'bg-error/10 border-error/50 text-on-surface'
              : 'bg-accent-container/60 border-accent text-on-accent-container'
          }`}
        >
          <div className="flex flex-col gap-0.5">
            <strong
              className={`text-title-md ${
                closedReason === 'manual' ? 'text-error' : 'text-primary'
              }`}
            >
              {closedReason === 'manual'
                ? `Stall Currently Closed · Timings: ${formattedHoursRange}`
                : closedReason === 'outside_hours'
                  ? `Closed Outside Opening Hours · Daily Timings: ${formattedHoursRange}`
                  : 'No Online Orders Right Now · Offline Stall Only'}
            </strong>
            <span>
              {closedReason === 'manual' ? (
                <>
                  {closedMessage} You can still view your past orders below.
                </>
              ) : closedReason === 'outside_hours' ? (
                <>
                  Our stall is offline right now and opens at <strong>{formattedHoursRange}</strong>. You can still view your past orders below!
                </>
              ) : (
                <>
                  You can still view your previous &amp; active orders below. Visit{' '}
                  <strong>{stallLocation.stallName}</strong> ({formattedHoursRange}) to order fresh at the stall!
                </>
              )}
            </span>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-1.5 bg-primary text-on-primary px-4 py-2 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 hover:opacity-95"
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Stall Location</span>
          </Link>
        </div>
      )}

      {/* Acceptance Policy Banner (Only shown when Online Ordering is Active) */}
      {isOrderingActive && (
        <div className="bg-primary-container/45 border border-primary/25 rounded-xl px-4 py-3 font-body text-body-sm text-on-surface flex flex-col gap-1">
          <strong className="text-primary">Order &amp; Payment Flow:</strong>
          <ul className="list-disc pl-5 text-on-surface-variant flex flex-col gap-0.5">
            <li>
              <strong>Stall Pickup:</strong> Fresh prep begins after stall acceptance. Pay Online orders get a blinking pay button once accepted; Pay at Stall orders pay via Cash or UPI QR when collecting.
            </li>
            <li>
              <strong>2 km Delivery:</strong> Fresh prep &amp; dispatch begin after stall acceptance. Pay Online orders pay right after acceptance; Pay on Delivery orders pay via Cash or UPI QR at your doorstep.
            </li>
          </ul>
        </div>
      )}

      {/* New Order Placed Banner (Only shown while waiting for initial stall acceptance) */}
      {showPlacedBanner && (
        <div
          role="status"
          className="bg-primary-container text-on-primary-container rounded-2xl border border-primary/25 p-5 flex items-start gap-3 shadow-sm"
        >
          <CheckCircle2 className="w-6 h-6 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <h2 className="font-title text-title-lg text-primary">
              Order #{newlyPlacedId} Placed Successfully!
            </h2>
            <p className="font-body text-body-sm text-on-primary-container">
              {!newlyPlacedOrder
                ? 'Your order has been sent straight to our stall counter. Keep this page open to watch live updates as we accept and prepare your stack.'
                : newlyIsDelivery && newlyIsOnline
                  ? 'Your 2 km Delivery order is with our counter. Keep this page open — as soon as the stall accepts it, your blinking Pay Online Now button will appear below.'
                  : newlyIsDelivery && !newlyIsOnline
                    ? 'Your 2 km Delivery order is with our counter. Fresh prep and delivery begin right after stall acceptance — pay via Cash or UPI QR upon delivery.'
                    : !newlyIsDelivery && newlyIsOnline
                      ? 'Your Stall Pickup order is with our counter. Keep this page open — as soon as the stall accepts it, your blinking Pay Online Now button will appear below.'
                      : 'Your Stall Pickup order is with our counter. Fresh prep begins right after stall acceptance — pay via Cash or UPI QR when collecting at the stall.'}
            </p>
          </div>
        </div>
      )}

      {/* Lookup by Mobile Number */}
      <form
        onSubmit={handlePhoneLookup}
        className="bg-surface-container rounded-xl border border-outline-variant p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3"
      >
        <div className="flex-1 flex flex-col gap-1">
          <label
            htmlFor="orders-phone-lookup"
            className="font-label text-label-sm text-on-surface-variant"
          >
            Ordering from another phone? Enter your 10-digit mobile number to view your orders:
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="orders-phone-lookup"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phoneSearch}
                onChange={(e) => {
                  setPhoneSearch(e.target.value);
                  if (phoneError) setPhoneError('');
                }}
                placeholder="10-digit mobile number"
                className="w-full rounded-full border border-outline-variant bg-surface-container-low pl-9 pr-4 py-2 font-mono text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-primary text-on-primary font-label text-label-sm hover:opacity-95"
            >
              Find Orders
            </button>
            {searchedPhone && (
              <button
                type="button"
                onClick={handleResetLookup}
                className="px-4 py-2 rounded-full border border-outline-variant font-label text-label-sm text-on-surface hover:border-primary"
              >
                Show This Device Orders
              </button>
            )}
          </div>
          {phoneError && (
            <p role="alert" className="text-label-sm text-error">
              {phoneError}
            </p>
          )}
        </div>
      </form>

      {/* Orders List */}
      {ordersLoading && displayedOrders.length === 0 ? (
        <div className="bg-surface-container rounded-xl border border-outline-variant p-8 text-center font-body text-body-md text-on-surface-variant">
          Loading your live orders...
        </div>
      ) : displayedOrders.length === 0 ? (
        <div className="bg-surface-container rounded-xl border border-outline-variant p-8 sm:p-12 text-center flex flex-col items-center gap-gutter-md">
          <PackageCheck className="w-12 h-12 text-primary/60" aria-hidden="true" />
          <h2 className="font-headline text-headline-sm text-primary">
            No Orders Found Yet
          </h2>
          <p className="font-body text-body-md text-on-surface-variant max-w-prose">
            You haven&apos;t placed an order yet (or try searching with the 10-digit mobile number you used at checkout).
          </p>
          <Link
            to="/menu"
            className="inline-flex items-center justify-center bg-accent text-on-accent px-6 py-3 rounded-full font-label text-label-lg hover:opacity-95"
          >
            Browse Menu
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-xl">
          {[
            activeOrdersList.length > 0 && {
              key: 'active',
              heading: `Active Orders (${activeOrdersList.length})`,
              list: activeOrdersList,
            },
            pastOrdersList.length > 0 && {
              key: 'past',
              heading:
                pastOrdersList.length === 1
                  ? 'Your Last Order'
                  : `Your Last Order & Past History (${pastOrdersList.length})`,
              list: pastOrdersList,
            },
          ]
            .filter(Boolean)
            .map((group) => (
              <div key={group.key} className="flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-sm text-primary border-b border-outline-variant pb-2">
                  {group.heading}
                </h2>
                <div className="flex flex-col gap-gutter-lg">
                  {group.list.map((order) => {
            const isDelivery = order.orderType === 'Delivery';
            const isCancelled = order.status === 'cancelled';
            const isCompleted = order.status === 'completed';
            const isMostRecentPast = order.orderId === lastCompletedOrCancelledId;
            const needsOnlinePaymentNow =
              (order.status === 'accepted' || order.status === 'ready') &&
              order.paymentMode === 'online' &&
              !order.isPaid &&
              order.paymentStatus !== 'customer_reported_paid' &&
              !isCancelled;
            const currentStep = getStepIndex(order.status);
            const mapsUrl = getGoogleMapsDirectionsUrl(stallLocation);
            const supportWaUrl = `https://wa.me/${String(
              brandProfile.whatsappNumber || ''
            ).replace(/[^\d]/g, '')}?text=${encodeURIComponent(
              `Hi ${brandProfile.brandName}! Question about my Order #${order.orderId} (${order.customerName}).`
            )}`;

            const topStatusBanner = isCompleted
              ? {
                  label: isMostRecentPast ? 'Your Last Order · Completed' : 'Order Completed',
                  detail: isDelivery
                    ? 'Delivered to your doorstep · Thank you!'
                    : 'Collected at stall · Thank you!',
                  style: 'bg-primary text-on-primary',
                  icon: CheckCircle2,
                }
              : isCancelled
                ? {
                    label: isMostRecentPast ? 'Your Last Order · Cancelled' : 'Order Cancelled',
                    detail: order.cancelReason || 'Cancelled by stall counter',
                    style: 'bg-error text-white',
                    icon: XCircle,
                  }
                  : order.status === 'ready'
                  ? {
                      label: isDelivery ? 'Out for 2 km Delivery' : 'Ready for Pickup',
                      detail: isDelivery
                        ? 'Rider is heading to your address'
                        : 'Ready at OAT STACK stall counter',
                      style: 'bg-accent text-on-accent',
                      icon: BellRing,
                    }
                  : order.status === 'accepted'
                    ? {
                        label: 'Accepted & Preparing',
                        detail: needsOnlinePaymentNow
                          ? 'Complete online payment below'
                          : 'Being freshly prepared right now',
                        style: 'bg-primary-container text-on-primary-container border border-primary/30',
                        icon: CheckCircle2,
                      }
                    : {
                        label: 'Pending Stall Acceptance',
                        detail: 'Waiting for our stall to accept',
                        style: 'bg-accent-container/70 text-on-accent-container border border-accent/40',
                        icon: Clock,
                      };
            const StatusIcon = topStatusBanner.icon;

            return (
              <article
                key={order.orderId}
                className={`rounded-2xl border p-5 sm:p-6 shadow-sm flex flex-col gap-gutter-md ${
                  needsOnlinePaymentNow
                    ? 'border-2 border-accent blink-order-pending'
                    : order.status === 'ready'
                      ? 'border-2 border-primary blink-order-ready'
                      : isCancelled
                        ? 'bg-surface-container border-error/50'
                        : isCompleted
                          ? 'bg-surface-container border-primary/40'
                          : 'bg-surface-container border-outline-variant'
                }`}
              >
                {/* Prominent Top Order Status Strip (Completed / Cancelled / Active) */}
                <div
                  role="status"
                  className={`rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-label text-label-sm ${topStatusBanner.style}`}
                >
                  <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider">
                    <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{topStatusBanner.label}</span>
                  </span>
                  <span className="font-body text-label-sm opacity-95">
                    {topStatusBanner.detail}
                  </span>
                </div>

                {/* Top Order Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-title-lg font-bold text-primary">
                        #{order.orderId}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                          isDelivery
                            ? 'bg-accent-container text-on-accent-container'
                            : 'bg-primary-container text-on-primary-container'
                        }`}
                      >
                        {isDelivery ? (
                          <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Store className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{isDelivery ? 'Local Delivery (2 km)' : 'Stall Pickup'}</span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                          order.isPaid
                            ? 'bg-primary text-on-primary'
                            : order.paymentStatus === 'customer_reported_paid'
                              ? 'bg-accent-container text-on-accent-container'
                              : needsOnlinePaymentNow
                                ? 'bg-error text-white font-bold animate-pulse'
                                : 'bg-surface-container-low border border-outline-variant text-on-surface-variant'
                        }`}
                      >
                        {order.isPaid
                          ? order.collectedVia
                            ? `Paid (${order.collectedVia}) ✓`
                            : 'Payment Verified ✓'
                          : order.paymentStatus === 'customer_reported_paid'
                            ? `Paid (${order.upiRef ? `Ref: ${order.upiRef}` : 'Verifying'})`
                            : order.paymentMode === 'online'
                              ? needsOnlinePaymentNow
                                ? 'UNPAID · PAY NOW!'
                                : 'Pay Online (UPI / QR)'
                              : isDelivery
                                ? 'Pay on Delivery'
                                : 'Pay at Stall'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-body-sm text-on-surface-variant">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {new Date(order.createdAtIso || order.createdAtMs).toLocaleString()}
                      </span>
                      <span>·</span>
                      <span>{order.customerName}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-mono text-headline-sm font-bold text-primary tabular-nums">
                      {formatPrice(order.total)}
                    </span>
                  </div>
                </div>

                {/* Live Order Status Tracker */}
                {isCancelled ? (
                  <div
                    role="alert"
                    className="bg-error/10 border border-error text-error rounded-xl p-4 flex items-start gap-2.5 font-body text-body-sm"
                  >
                    <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <strong>Order Cancelled</strong>
                      {order.cancelReason ? `: ${order.cancelReason}` : ' by stall counter.'}
                    </div>
                  </div>
                ) : (
                  <div className="bg-surface-container-low rounded-xl border border-outline-variant p-4 flex flex-col gap-3">
                    <div className="grid grid-cols-4 gap-2">
                      {STATUS_STEPS.map((step, idx) => {
                        const done = idx <= currentStep;
                        const active = idx === currentStep;
                        return (
                          <div key={step.key} className="flex flex-col gap-1.5">
                            <div
                              className={`h-2 rounded-full transition-colors ${
                                done ? 'bg-primary' : 'bg-outline-variant/50'
                              }`}
                            />
                            <span
                              className={`font-label text-label-sm leading-tight ${
                                active
                                  ? 'text-primary font-bold'
                                  : done
                                    ? 'text-primary'
                                    : 'text-on-surface-variant'
                              }`}
                            >
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {order.status === 'pending' && (
                      <p className="font-body text-body-sm text-on-surface-variant pt-1 border-t border-outline-variant/60">
                        Waiting for stall acceptance —{' '}
                        {order.paymentMode === 'online'
                          ? isDelivery
                            ? 'your Pay Online button will light up here as soon as our stall accepts your 2 km delivery order.'
                            : 'your Pay Online button will light up here as soon as our stall accepts your pickup order.'
                          : isDelivery
                            ? 'fresh prep and 2 km delivery start once accepted, with Cash or UPI QR collected on delivery.'
                            : 'fresh preparation starts once accepted, and you can pay via Cash or UPI QR at the stall.'}
                      </p>
                    )}

                    {(order.status === 'accepted' || order.status === 'ready') &&
                      order.paymentMode === 'online' &&
                      !order.isPaid &&
                      order.paymentStatus !== 'customer_reported_paid' && (
                        <div
                          role="alert"
                          className="bg-accent-container border-2 border-accent rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex flex-col gap-0.5">
                            <span className="inline-flex items-center gap-1.5 font-title text-title-md text-primary font-bold">
                              <BellRing className="w-4 h-4 text-accent animate-bounce" aria-hidden="true" />
                              <span>
                                ACTION REQUIRED · {isDelivery ? 'Delivery' : 'Pickup'} Order Accepted!
                              </span>
                            </span>
                            <span className="font-body text-body-sm text-on-accent-container font-semibold">
                              {isDelivery
                                ? 'Our stall is waiting for your online UPI payment — pay now so we can prepare & dispatch your 2 km delivery!'
                                : 'Our stall is waiting for your online UPI payment — pay now so we can prepare your pickup bowl right away!'}
                            </span>
                          </div>
                          <Link
                            to={`/pay?order=${encodeURIComponent(order.orderId)}&amount=${encodeURIComponent(order.total)}`}
                            className="inline-flex items-center gap-2 bg-accent text-on-accent px-5 py-2.5 rounded-full font-label text-label-md font-bold blink-cta-ring hover:opacity-95 shrink-0"
                          >
                            <QrCode className="w-4 h-4" aria-hidden="true" />
                            <span>Pay Online Now · {formatPrice(order.total)}</span>
                          </Link>
                        </div>
                      )}

                    {order.status === 'accepted' &&
                      (order.paymentMode !== 'online' ||
                        order.isPaid ||
                        order.paymentStatus === 'customer_reported_paid') && (
                        <p
                          role="status"
                          className="font-body text-body-sm text-primary font-semibold pt-1 border-t border-outline-variant/60"
                        >
                          {order.paymentMode === 'online'
                            ? isDelivery
                              ? '✓ Accepted & Paid — Freshly preparing your order for 2 km delivery now!'
                              : '✓ Accepted & Paid — Freshly preparing your pickup order now!'
                            : isDelivery
                              ? '✓ Accepted by Stall — Freshly preparing your 2 km delivery! Pay via Cash or UPI QR on arrival.'
                              : '✓ Accepted by Stall — Freshly preparing your pickup order! Pay via Cash or UPI QR at the stall.'}
                        </p>
                      )}

                    {order.status === 'ready' &&
                      (order.paymentMode !== 'online' ||
                        order.isPaid ||
                        order.paymentStatus === 'customer_reported_paid') && (
                        <p
                          role="status"
                          className="font-body text-body-sm text-primary font-semibold pt-1 border-t border-outline-variant/60"
                        >
                          {order.paymentMode === 'online'
                            ? isDelivery
                              ? '✓ Out for 2 km Delivery — Already paid online; our rider is on the way!'
                              : '✓ Ready for Pickup — Already paid online! Come collect your fresh stack at the stall.'
                            : isDelivery
                              ? '✓ Out for 2 km Delivery — Keep Cash or UPI ready to pay when your order arrives.'
                              : '✓ Ready for Pickup — Come collect your fresh stack and pay via Cash or UPI QR at the stall.'}
                        </p>
                      )}
                  </div>
                )}

                {/* Items List */}
                <div className="flex flex-col gap-2.5">
                  {order.items?.map((item, idx) => {
                    const isCustom = Boolean(
                      item.isCustomStack || item.productId?.startsWith('custom-')
                    );
                    return (
                      <div
                        key={item.cartItemId || idx}
                        className={`flex items-start justify-between gap-3 rounded-lg p-3 ${
                          isCustom
                            ? 'bg-accent-container/20 border border-accent/40'
                            : 'bg-surface-container-low border border-outline-variant/70'
                        }`}
                      >
                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-title text-title-md text-primary">
                              {item.quantity}× {item.name}
                            </span>
                            {isCustom && (
                              <span className="px-2 py-0.5 rounded-full bg-accent text-on-accent font-label text-label-sm">
                                CUSTOM STACK
                              </span>
                            )}
                          </div>
                          {isCustom && item.customBuild ? (
                            <div className="font-body text-body-sm text-on-surface-variant flex flex-col gap-0.5">
                              <span>
                                <strong>A) Base:</strong> {item.customBuild.base}
                              </span>
                              <span>
                                <strong>B) Spread / Sweetener:</strong> {item.customBuild.spread}
                              </span>
                              <span>
                                <strong>C) Toppings:</strong>{' '}
                                {item.customBuild.toppings?.length
                                  ? item.customBuild.toppings.join(', ')
                                  : 'None'}
                              </span>
                            </div>
                          ) : (
                            item.subtitle && (
                              <span className="font-body text-body-sm text-on-surface-variant">
                                {item.subtitle}
                              </span>
                            )
                          )}
                        </div>
                        <span className="font-mono text-mono-md text-primary tabular-nums shrink-0">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Pickup / Delivery Address Box */}
                <div className="rounded-lg bg-surface-container-low border border-outline-variant p-3.5 flex flex-wrap items-center justify-between gap-3 text-body-sm">
                  {isDelivery ? (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                      <div>
                        <strong className="text-primary">Delivery Address:</strong>{' '}
                        <span className="text-on-surface">{order.deliveryAddress}</span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start gap-2">
                        <Store className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                        <div>
                          <strong className="text-primary">
                            Pickup at {stallLocation.stallName}
                          </strong>
                          <div className="text-on-surface-variant">
                            {stallLocation.streetAddress}
                          </div>
                        </div>
                      </div>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-primary font-label text-label-sm hover:text-accent underline underline-offset-4"
                      >
                        <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Directions</span>
                      </a>
                    </>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-variant">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {order.paymentMode === 'online' &&
                      order.status !== 'pending' &&
                      !order.isPaid &&
                      order.paymentStatus !== 'customer_reported_paid' &&
                      !isCancelled && (
                        <Link
                          to={`/pay?order=${encodeURIComponent(order.orderId)}&amount=${encodeURIComponent(order.total)}`}
                          className="inline-flex items-center gap-1.5 bg-accent text-on-accent px-4 py-2 rounded-full font-label text-label-sm font-bold blink-cta-ring hover:opacity-95"
                        >
                          <QrCode className="w-4 h-4" aria-hidden="true" />
                          <span>Pay Online Now · {formatPrice(order.total)}</span>
                        </Link>
                      )}

                    {isOrderingActive && (
                      <button
                        type="button"
                        onClick={() => handleReorder(order)}
                        className="inline-flex items-center gap-1.5 bg-surface-container-low border border-outline-variant hover:border-primary text-primary px-4 py-2 rounded-full font-label text-label-sm"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reorder</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      to="/#reviews"
                      className="font-label text-label-sm text-primary hover:text-accent underline underline-offset-4"
                    >
                      Rate Items
                    </Link>
                    <a
                      href={supportWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-label text-label-sm text-on-surface-variant hover:text-primary"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Need Help?</span>
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
                </div>
              </div>
            ))}
        </div>
      )}
    </section>
  );
}
