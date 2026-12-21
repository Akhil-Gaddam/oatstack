import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import ShowcaseNoticeCard from '../components/ShowcaseNoticeCard';
import { useOrders } from '../context/OrderContext';
import { useStore } from '../context/StoreContext';
import { STORE_CONFIG, formatPrice } from '../data/products';

const UPI_APPS = ['GPay', 'PhonePe', 'Paytm', 'Other UPI'];

export default function Pay() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const orderId = searchParams.get('order') || '';
  const amountRaw = Number(searchParams.get('amount'));
  const hasValidAmount = Number.isFinite(amountRaw) && amountRaw > 0;
  const formattedAmount = hasValidAmount ? formatPrice(amountRaw) : null;

  const {
    qrImageUrl: storeQrUrl,
    upiId: storeUpiId,
    isOrderingActive,
    brandProfile,
    stallLocation,
  } = useStore();
  const { orders, reportCustomerPayment } = useOrders();

  const matchedOrder = orders.find((o) => o.orderId === orderId) || null;
  const isDelivery = matchedOrder?.orderType === 'Delivery';
  const qrImageUrl = storeQrUrl || STORE_CONFIG.paymentConfig?.qrImageUrl || '';
  const upiId = storeUpiId || STORE_CONFIG.paymentConfig?.upiId || '';
  const paymentLinkUrl = STORE_CONFIG.paymentConfig?.paymentLinkUrl || '';

  const [copiedUpi, setCopiedUpi] = useState(false);
  const [paymentApp, setPaymentApp] = useState(UPI_APPS[0]);
  const [upiRef, setUpiRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOrderingActive) {
    return <ShowcaseNoticeCard title="Online Payments Are Paused Right Now" />;
  }

  const upiDeepLink = upiId
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
        brandProfile.brandName
      )}${hasValidAmount ? `&am=${amountRaw}` : ''}&cu=INR&tn=${encodeURIComponent(
        `Order #${orderId || 'OAT-STACK'}`
      )}`
    : '';

  const handleCopyUpi = async () => {
    if (!upiId) return;
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleConfirmPaid = async (event) => {
    event.preventDefault();
    if (!orderId) {
      navigate('/orders');
      return;
    }

    const cleanRef = upiRef.trim();
    if (cleanRef.length < 6) {
      setErrorMsg(
        'Please enter your UPI Transaction / UTR Reference No. (at least 6 characters from your payment receipt) so the stall can verify your payment.'
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      await reportCustomerPayment(orderId, {
        upiRef: cleanRef,
        paymentApp,
      });
      navigate('/orders');
    } catch (err) {
      setErrorMsg(
        err?.message || 'Unable to notify the stall right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const alreadyPaidOrReported =
    matchedOrder?.isPaid || matchedOrder?.paymentStatus === 'customer_reported_paid';

  return (
    <section className="max-w-2xl mx-auto px-page-margin py-section-sm lg:py-section-lg">
      <div className="bg-surface-container rounded-2xl border border-outline-variant p-6 sm:p-8 shadow-sm flex flex-col items-center text-center gap-5">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
          <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            OAT STACK ·{' '}
            {matchedOrder
              ? isDelivery
                ? '2 km Delivery · Online Payment'
                : 'Stall Pickup · Online Payment'
              : 'Online Payment'}
          </span>
        </span>

        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-md text-primary">
            Pay for Order #{orderId || 'OAT-STACK'}
          </h1>
          {formattedAmount && (
            <p className="font-mono text-headline-sm font-bold text-primary tabular-nums">
              Total Payable: {formattedAmount}
            </p>
          )}
        </div>

        {qrImageUrl ? (
          <div className="bg-surface-container-low rounded-xl border border-outline-variant p-4 max-w-xs w-full flex flex-col items-center gap-2">
            <img
              src={qrImageUrl}
              alt="OAT STACK UPI Payment QR Code"
              className="w-60 h-60 object-contain rounded-md bg-white"
            />
            <span className="font-body text-body-sm text-on-surface-variant">
              Scan with GPay, PhonePe, Paytm, or any UPI app
            </span>
          </div>
        ) : (
          <div className="bg-surface-container-low rounded-xl border border-outline-variant p-6 w-full flex flex-col items-center gap-2 text-on-surface-variant">
            <QrCode className="w-10 h-10 text-primary/60" aria-hidden="true" />
            <p className="font-body text-body-sm max-w-sm">
              {isDelivery
                ? 'Our UPI QR code is not uploaded yet. You can pay via QR or cash directly when your delivery arrives.'
                : 'Our UPI QR code is not uploaded yet. You can pay via QR or cash directly when picking up at the stall.'}
            </p>
          </div>
        )}

        {upiId && (
          <div className="w-full bg-surface-container-low rounded-lg border border-outline-variant px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-body-sm text-primary break-all">
              UPI ID: {upiId}
            </span>
            <button
              type="button"
              onClick={handleCopyUpi}
              className="inline-flex items-center gap-1.5 text-primary font-label text-label-sm hover:text-accent"
            >
              {copiedUpi ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy UPI ID</span>
                </>
              )}
            </button>
          </div>
        )}

        {(paymentLinkUrl || upiDeepLink) && (
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            {paymentLinkUrl && (
              <a
                href={paymentLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-full font-label text-label-lg hover:opacity-95"
              >
                <ExternalLink className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Open Payment Link</span>
              </a>
            )}
            {upiDeepLink && (
              <a
                href={upiDeepLink}
                className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-full font-label text-label-lg hover:opacity-95"
              >
                <ExternalLink className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Pay via UPI App</span>
              </a>
            )}
          </div>
        )}

        {/* Direct In-Site Payment Confirmation (No WhatsApp needed) */}
        {alreadyPaidOrReported ? (
          <div
            role="status"
            className="w-full bg-primary-container text-on-primary-container rounded-xl p-4 flex flex-col items-center gap-2"
          >
            <div className="flex items-center gap-2 font-title text-title-md text-primary">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              <span>
                {matchedOrder?.isPaid
                  ? 'Payment Verified by Stall!'
                  : 'Payment Confirmation Sent to Stall!'}
              </span>
            </div>
            {(matchedOrder?.paymentApp || matchedOrder?.upiRef) && (
              <span className="font-mono text-label-sm">
                {matchedOrder?.paymentApp ? `${matchedOrder.paymentApp} · ` : ''}
                {matchedOrder?.upiRef ? `Ref: ${matchedOrder.upiRef}` : ''}
              </span>
            )}
            <Link
              to="/orders"
              className="mt-1 inline-flex items-center justify-center bg-primary text-on-primary px-5 py-2 rounded-full font-label text-label-sm"
            >
              Back to Your Orders
            </Link>
          </div>
        ) : (
          (qrImageUrl || upiId || paymentLinkUrl) &&
          orderId && (
            <form
              onSubmit={handleConfirmPaid}
              noValidate
              className="w-full bg-surface-container-low rounded-xl border border-outline-variant p-4 sm:p-5 flex flex-col gap-3.5 text-left"
            >
              <div className="flex flex-col gap-0.5">
                <h2 className="font-title text-title-md text-primary">
                  Confirm Your Payment Details
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {isDelivery
                    ? 'After paying via UPI, enter your Transaction / UTR Reference No. below so our stall immediately gets your payment alert and dispatches your 2 km delivery.'
                    : 'After paying via UPI, enter your Transaction / UTR Reference No. below so our stall immediately gets your payment alert and prepares your pickup order.'}
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">
                  Which App Did You Pay With?
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {UPI_APPS.map((app) => {
                    const active = paymentApp === app;
                    return (
                      <button
                        key={app}
                        type="button"
                        onClick={() => setPaymentApp(app)}
                        aria-pressed={active}
                        className={`px-3 py-1.5 rounded-full font-label text-label-sm transition-colors ${
                          active
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container text-on-surface border border-outline-variant hover:border-primary'
                        }`}
                      >
                        {app}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="upi-ref-input"
                  className="font-label text-label-sm text-on-surface"
                >
                  UPI Transaction / 12-Digit UTR Ref No. *
                </label>
                <input
                  id="upi-ref-input"
                  type="text"
                  value={upiRef}
                  onChange={(e) => {
                    setUpiRef(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="e.g. 435129847120 (shown on payment receipt)"
                  className="rounded-md border border-outline-variant bg-surface-container px-3.5 py-2.5 font-mono text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="text-body-sm text-error">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-accent text-on-accent px-6 py-3 rounded-full font-label text-label-lg hover:opacity-95 disabled:opacity-60"
              >
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span>
                  {submitting
                    ? 'Sending Confirmation...'
                    : `I Have Paid${formattedAmount ? ` ${formattedAmount}` : ''} · Notify Stall`}
                </span>
              </button>
            </form>
          )
        )}

        <div className="flex items-center gap-2 text-body-sm text-on-surface-variant pt-2 border-t border-outline-variant w-full justify-center">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span>{stallLocation.stallName}</span>
          <span>·</span>
          <Link to="/orders" className="text-primary hover:text-accent font-label">
            Your Orders
          </Link>
        </div>
      </div>
    </section>
  );
}
