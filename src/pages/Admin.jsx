import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Banknote,
  Bell,
  BellOff,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  FileSpreadsheet,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  Power,
  QrCode,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import AdminAnalyticsModal from '../components/AdminAnalyticsModal';
import AdminBrandSettings from '../components/AdminBrandSettings';
import AdminMenuEditor from '../components/AdminMenuEditor';
import AdminRestoreModal from '../components/AdminRestoreModal';
import AdminSalesSheetModal from '../components/AdminSalesSheetModal';
import AdminStallMapPicker from '../components/AdminStallMapPicker';
import StarRating from '../components/StarRating';
import { useOrders } from '../context/OrderContext';
import {
  getReviewHighlights,
  getReviewProductNames,
  useReviews,
} from '../context/ReviewContext';
import { useStore } from '../context/StoreContext';
import { STORE_CONFIG, formatPrice, formatTime12h } from '../data/products';
import {
  playIndicationSound,
  showBrowserNotification,
  unlockNotificationAudio,
} from '../utils/notifications';

export default function Admin() {
  const {
    isStallOpen,
    rawIsStallOpen,
    autoScheduleEnabled,
    isWithinHours,
    onlineOrderingEnabled,
    openTime,
    closeTime,
    closedMessage,
    soldOutIds,
    products,
    analytics,
    deletedBackups,
    brandProfile,
    saveProduct,
    qrImageUrl,
    upiId,
    hoursBadge,
    summaryHours,
    isAdminUnlocked,
    unlockAdmin,
    unlockAdminDirectly,
    lockAdmin,
    updateTimings,
    toggleProductStock,
    setAllInStock,
    setAllSoldOut,
    resetStoreSettings,
  } = useStore();

  const {
    reviews,
    overallStats,
    deleteReview,
    resetReviews,
    feedbackList,
    unreadFeedbackCount,
    markFeedbackRead,
    deleteFeedback,
  } = useReviews();

  const {
    orders,
    pendingOrdersCount,
    reportedPaymentsCount,
    cloudError,
    reconnectOrders,
    updateOrderStatus,
    toggleOrderPaid,
    completeOrderWithPayment,
  } = useOrders();

  const navigate = useNavigate();
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [authTab, setAuthTab] = useState('otp'); // 'otp' | 'pin'
  const [otpSent, setOtpSent] = useState(false);
  const [expectedOwnerOtp, setExpectedOwnerOtp] = useState('');
  const [ownerOtpExpiryMs, setOwnerOtpExpiryMs] = useState(0);
  const [ownerOtpInput, setOwnerOtpInput] = useState('');
  const [ownerOtpStatus, setOwnerOtpStatus] = useState('');
  const [ownerOtpError, setOwnerOtpError] = useState('');
  const [sendingOwnerOtp, setSendingOwnerOtp] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);
  const [orderTab, setOrderTab] = useState('active');
  const [orderTypeFilter, setOrderTypeFilter] = useState('all');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [quickPriceEditId, setQuickPriceEditId] = useState(null);
  const [quickPriceDraft, setQuickPriceDraft] = useState('');
  const [hasUnsavedEdit, setHasUnsavedEdit] = useState(false);
  const [incomingOrderBanner, setIncomingOrderBanner] = useState(null);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [salesSheetOpen, setSalesSheetOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreToast, setRestoreToast] = useState('');
  const prevOrderIdsRef = useRef(null);
  const prevReportedIdsRef = useRef(null);
  const hasUnsavedEditRef = useRef(false);
  const quickPriceRef = useRef(null);

  useEffect(() => {
    hasUnsavedEditRef.current = hasUnsavedEdit;
  }, [hasUnsavedEdit]);

  useEffect(() => {
    quickPriceRef.current = quickPriceEditId;
  }, [quickPriceEditId]);

  const scrollToLiveOrders = () => {
    setOrderTab('active');
    setOrderTypeFilter('all');
    setTimeout(() => {
      document.getElementById('live-orders')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  };

  useEffect(() => {
    if (pendingOrdersCount === 0 && reportedPaymentsCount === 0) {
      setIncomingOrderBanner(null);
    }
  }, [pendingOrdersCount, reportedPaymentsCount]);

  // Distinct sounds, browser alerts, and smart auto-scroll vs unsaved-edit alert banner
  useEffect(() => {
    const currentIds = new Set(orders.map((o) => o.orderId));
    const currentReportedIds = new Set(
      orders
        .filter((o) => o.paymentStatus === 'customer_reported_paid' && !o.isPaid)
        .map((o) => o.orderId)
    );

    if (prevOrderIdsRef.current !== null && isAdminUnlocked) {
      const newlyArrived = orders.filter(
        (o) => o.status === 'pending' && !prevOrderIdsRef.current.has(o.orderId)
      );
      const newlyPaidOnline = orders.filter(
        (o) =>
          o.paymentStatus === 'customer_reported_paid' &&
          !o.isPaid &&
          !prevReportedIdsRef.current.has(o.orderId)
      );

      const activeTag = document.activeElement?.tagName;
      const isCurrentlyEditing =
        hasUnsavedEditRef.current ||
        quickPriceRef.current !== null ||
        activeTag === 'INPUT' ||
        activeTag === 'TEXTAREA' ||
        activeTag === 'SELECT';

      if (newlyArrived.length > 0) {
        if (soundEnabled) {
          playIndicationSound('owner_new_delivery');
        }
        const first = newlyArrived[0];
        const summaryTitle = `New 2 km Delivery Order #${first.orderId}!`;
        const summaryDetail = `${first.customerName} · ${formatPrice(first.total)} (${
          first.paymentMode === 'online' ? 'Online UPI' : 'Pay on Delivery'
        })`;

        showBrowserNotification(summaryTitle, summaryDetail);
        setOrderTab('active');
        setOrderTypeFilter('all');

        if (isCurrentlyEditing) {
          setIncomingOrderBanner({
            mode: 'editing_pause',
            title: summaryTitle,
            detail: `${summaryDetail} — Save your edits below first, then jump to Live Orders!`,
          });
        } else {
          setIncomingOrderBanner({
            mode: 'auto_jumped',
            title: summaryTitle,
            detail: summaryDetail,
          });
          setTimeout(() => {
            document.getElementById('live-orders')?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          }, 80);
        }
      } else if (newlyPaidOnline.length > 0) {
        if (soundEnabled) {
          playIndicationSound('owner_online_paid');
        }
        const firstPaid = newlyPaidOnline[0];
        const paidTitle = `Customer Paid Online · #${firstPaid.orderId}!`;
        const paidDetail = `${firstPaid.paymentApp || 'UPI'} · Ref: ${
          firstPaid.upiRef || 'Check UPI'
        } · ${formatPrice(firstPaid.total)}`;

        showBrowserNotification(paidTitle, paidDetail);

        if (isCurrentlyEditing) {
          setIncomingOrderBanner({
            mode: 'editing_pause',
            title: paidTitle,
            detail: `${paidDetail} — Save your edits below first, then verify & start prep!`,
          });
        } else {
          setIncomingOrderBanner({
            mode: 'auto_jumped',
            title: paidTitle,
            detail: paidDetail,
          });
          setTimeout(() => {
            document.getElementById('live-orders')?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          }, 80);
        }
      }
    }

    prevOrderIdsRef.current = currentIds;
    prevReportedIdsRef.current = currentReportedIds;
  }, [orders, isAdminUnlocked, soundEnabled]);

  // Guard browser Back / reload while unlocked in Owner Dashboard so owner isn't kicked out accidentally
  useEffect(() => {
    if (!isAdminUnlocked) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.history.pushState({ adminGuard: true }, '');
    const handlePopState = () => {
      const leave = window.confirm(
        'Are you sure you want to leave or lock the Stall Owner Dashboard?'
      );
      if (leave) {
        lockAdmin();
      } else {
        window.history.pushState({ adminGuard: true }, '');
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isAdminUnlocked, lockAdmin]);

  const handleConfirmViewMenu = () => {
    if (
      window.confirm(
        'Leave Owner Dashboard to open the live customer menu? (Your dashboard stays unlocked unless you click Lock.)'
      )
    ) {
      navigate('/menu');
    }
  };

  const handleConfirmLock = () => {
    if (
      window.confirm(
        'Are you sure you want to lock & log out of the Stall Owner Dashboard?'
      )
    ) {
      lockAdmin();
    }
  };

  const handleQrFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 420;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        updateTimings({ qrImageUrl: compressed });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const activeOrders = orders.filter(
    (o) => o.status === 'pending' || o.status === 'accepted' || o.status === 'ready'
  );
  const archivedOrders = orders.filter(
    (o) => o.status === 'completed' || o.status === 'cancelled'
  );
  const tabScopedOrders =
    orderTab === 'active'
      ? activeOrders
      : orderTab === 'completed'
        ? archivedOrders
        : orders;
  const pickupCountInTab = tabScopedOrders.filter((o) => o.orderType !== 'Delivery').length;
  const deliveryCountInTab = tabScopedOrders.filter((o) => o.orderType === 'Delivery').length;
  const visibleOrders =
    orderTypeFilter === 'all'
      ? tabScopedOrders
      : tabScopedOrders.filter((o) =>
          orderTypeFilter === 'Delivery'
            ? o.orderType === 'Delivery'
            : o.orderType !== 'Delivery'
        );

  const paidRevenue = orders
    .filter((o) => o.isPaid || o.status === 'completed')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

  const configuredOwnerEmail =
    brandProfile?.ownerEmail || STORE_CONFIG.ownerAuth?.ownerEmail || '';
  const emailJsCfg = STORE_CONFIG.ownerAuth || {};
  const hasEmailJsKeys = Boolean(
    emailJsCfg.emailJsServiceId &&
      emailJsCfg.emailJsTemplateId &&
      emailJsCfg.emailJsPublicKey
  );

  const maskEmail = (email) => {
    const parts = String(email || '').split('@');
    if (parts.length !== 2) return email;
    const local = parts[0];
    const maskedLocal =
      local.length <= 2 ? `${local[0] || '*'}*` : `${local.slice(0, 2)}***`;
    return `${maskedLocal}@${parts[1]}`;
  };

  const handleSendOwnerOtp = async () => {
    if (!configuredOwnerEmail) {
      setOwnerOtpError(
        'Owner email is not set yet. Unlock with your Backup PIN below and add your email in Brand & Contact Settings (or STORE_CONFIG.ownerAuth.ownerEmail).'
      );
      return;
    }
    if (!hasEmailJsKeys) {
      setOwnerOtpError(
        'EmailJS keys are not added yet in STORE_CONFIG.ownerAuth (products.js). Use Backup PIN below until you add them.'
      );
      return;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    setSendingOwnerOtp(true);
    setOwnerOtpError('');
    setOwnerOtpStatus('');

    try {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: emailJsCfg.emailJsServiceId,
          template_id: emailJsCfg.emailJsTemplateId,
          user_id: emailJsCfg.emailJsPublicKey,
          template_params: {
            to_email: configuredOwnerEmail,
            otp_code: code,
            brand_name: brandProfile?.brandName || 'OAT STACK',
          },
        }),
      });
      if (!res.ok) {
        throw new Error('Email service returned an error. Check your EmailJS IDs.');
      }
      setExpectedOwnerOtp(code);
      setOwnerOtpExpiryMs(Date.now() + 5 * 60 * 1000);
      setOtpSent(true);
      setOwnerOtpInput('');
      setOwnerOtpStatus(`6-digit OTP sent to ${maskEmail(configuredOwnerEmail)} (valid 5 mins).`);
    } catch (err) {
      setOwnerOtpError(
        err?.message || 'Could not send OTP email. Check internet or use Backup PIN.'
      );
    } finally {
      setSendingOwnerOtp(false);
    }
  };

  const handleVerifyOwnerOtp = (event) => {
    event.preventDefault();
    const cleaned = ownerOtpInput.replace(/\D/g, '');
    if (!expectedOwnerOtp || Date.now() > ownerOtpExpiryMs) {
      setOwnerOtpError('OTP expired. Please tap Resend OTP.');
      return;
    }
    if (cleaned !== expectedOwnerOtp) {
      setOwnerOtpError('Incorrect 6-digit OTP. Please check your email and try again.');
      return;
    }
    setOwnerOtpError('');
    setOwnerOtpInput('');
    setOtpSent(false);
    setExpectedOwnerOtp('');
    unlockAdminDirectly();
  };

  const handleUnlock = (event) => {
    event.preventDefault();
    const ok = unlockAdmin(pinInput);
    if (!ok) {
      setPinError('Incorrect PIN. Check STORE_CONFIG.adminPin in products.js.');
      return;
    }
    setPinError('');
    setPinInput('');
  };

  const availableCount = products.length - soldOutIds.length;

  const handleCopyConfig = async () => {
    const snippet = {
      isStallOpen,
      onlineOrderingEnabled,
      openTime,
      closeTime,
      weekdayHours: `${formatTime12h(openTime)} – ${formatTime12h(closeTime)}`,
      weekendHours: `${formatTime12h(openTime)} – ${formatTime12h(closeTime)}`,
      summaryHours,
      closedMessage,
      soldOutProductIds: soldOutIds,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(snippet, null, 2));
      setCopiedConfig(true);
      setTimeout(() => setCopiedConfig(false), 2000);
    } catch {
      setCopiedConfig(false);
    }
  };

  if (!isAdminUnlocked) {
    return (
      <section className="max-w-md mx-auto px-page-margin py-section-lg">
        <div className="bg-surface-container rounded-xl border border-outline-variant p-6 sm:p-8 shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary-container text-on-primary-container">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <h1 className="font-headline text-headline-sm text-primary">
                Stall Owner Admin
              </h1>
              <p className="font-body text-body-sm text-on-surface-variant">
                Manage opening timings &amp; completed items
              </p>
            </div>
          </div>

          {/* Auth Method Tabs: Email OTP vs Backup PIN */}
          <div className="grid grid-cols-2 rounded-full bg-surface-container-low border border-outline-variant p-1 gap-1">
            <button
              type="button"
              onClick={() => {
                setAuthTab('otp');
                setPinError('');
              }}
              className={`py-2 rounded-full font-label text-label-sm font-bold transition-colors ${
                authTab === 'otp'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              Email OTP Login
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('pin');
                setOwnerOtpError('');
              }}
              className={`py-2 rounded-full font-label text-label-sm font-bold transition-colors ${
                authTab === 'pin'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              Backup Owner PIN
            </button>
          </div>

          {authTab === 'otp' ? (
            <div className="flex flex-col gap-gutter-md pt-1">
              <div className="bg-surface-container-low rounded-xl border border-outline-variant p-3.5 flex flex-col gap-1 text-body-sm">
                <div className="flex items-center gap-2 font-label text-label-sm text-primary font-semibold">
                  <Mail className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>
                    Owner Email:{' '}
                    {configuredOwnerEmail
                      ? maskEmail(configuredOwnerEmail)
                      : 'Not set yet'}
                  </span>
                </div>
                <span className="text-[11px] text-on-surface-variant">
                  Owner Mobile: {brandProfile?.phoneDisplay || STORE_CONFIG.phoneDisplay}
                </span>
              </div>

              {!otpSent ? (
                <button
                  type="button"
                  onClick={handleSendOwnerOtp}
                  disabled={sendingOwnerOtp}
                  className="w-full inline-flex items-center justify-center gap-2 bg-accent text-on-accent px-6 py-3.5 rounded-full font-label text-label-lg font-bold hover:opacity-95 disabled:opacity-60"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {sendingOwnerOtp ? 'Sending OTP...' : 'Send 6-Digit OTP to Owner Email'}
                  </span>
                </button>
              ) : (
                <form onSubmit={handleVerifyOwnerOtp} className="flex flex-col gap-3">
                  {ownerOtpStatus && (
                    <p role="status" className="text-body-sm text-primary font-semibold">
                      {ownerOtpStatus}
                    </p>
                  )}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="owner-otp-input"
                      className="font-label text-label-md text-on-surface"
                    >
                      Enter 6-Digit Email OTP
                    </label>
                    <input
                      id="owner-otp-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      autoFocus
                      value={ownerOtpInput}
                      onChange={(e) => {
                        setOwnerOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                        if (ownerOtpError) setOwnerOtpError('');
                      }}
                      placeholder="• • • • • •"
                      className="w-full text-center tracking-[0.5em] rounded-md border border-outline-variant bg-surface-container-low px-4 py-3 font-mono text-headline-sm text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={ownerOtpInput.length !== 6}
                    className="w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-6 py-3.5 rounded-full font-label text-label-lg font-bold hover:opacity-95 disabled:opacity-50"
                  >
                    <Unlock className="w-4 h-4 text-accent" aria-hidden="true" />
                    <span>Verify OTP &amp; Unlock</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSendOwnerOtp}
                    disabled={sendingOwnerOtp}
                    className="text-label-sm text-primary font-semibold hover:underline self-center"
                  >
                    Resend OTP
                  </button>
                </form>
              )}

              {ownerOtpError && (
                <div
                  role="alert"
                  className="bg-error/10 border border-error/40 rounded-lg p-3 text-body-sm text-error flex flex-col gap-2"
                >
                  <span>{ownerOtpError}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('pin');
                      setOwnerOtpError('');
                    }}
                    className="self-start underline font-label text-label-sm text-primary font-bold"
                  >
                    Switch to Backup Owner PIN →
                  </button>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleUnlock} className="flex flex-col gap-gutter-md pt-1">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-pin"
                  className="font-label text-label-md text-on-surface"
                >
                  Enter Backup Admin PIN
                </label>
                <input
                  id="admin-pin"
                  type="password"
                  inputMode="numeric"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    if (pinError) setPinError('');
                  }}
                  placeholder="Enter your 4-digit admin PIN"
                  className={`rounded-md border px-4 py-3 font-mono text-body-md text-on-surface bg-surface-container-low focus:outline-none focus:ring-2 ${
                    pinError
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                />
                {pinError && (
                  <p role="alert" className="text-body-sm text-error">
                    {pinError}
                  </p>
                )}
                <p className="font-body text-label-sm text-on-surface-variant">
                  Backup PIN in <code className="font-mono">STORE_CONFIG.adminPin</code>.
                </p>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-6 py-3.5 rounded-full font-label text-label-lg hover:opacity-95"
              >
                <Unlock className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Unlock Stall Controls</span>
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-section-lg flex flex-col gap-gutter-xl">
      {/* Floating Sticky Alert Banner if New Order / Payment arrives while editing */}
      {incomingOrderBanner && (
        <div
          role="alert"
          aria-live="assertive"
          className="sticky top-[74px] z-40 bg-accent text-on-accent rounded-2xl border-2 border-white/60 px-5 py-3.5 shadow-xl flex flex-wrap items-center justify-between gap-3 blink-cta-ring"
        >
          <div className="flex items-start gap-3 min-w-0">
            <BellRing className="w-5 h-5 shrink-0 mt-0.5 animate-bounce" aria-hidden="true" />
            <div className="flex flex-col gap-0.5 min-w-0">
              <strong className="font-title text-title-md font-bold">
                {incomingOrderBanner.title}
              </strong>
              <span className="font-body text-body-sm opacity-95">
                {incomingOrderBanner.detail}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                scrollToLiveOrders();
                setIncomingOrderBanner(null);
              }}
              className="px-4 py-1.5 rounded-full bg-surface text-primary font-label text-label-sm font-bold hover:opacity-95"
            >
              Jump to Live Orders ↑
            </button>
            <button
              type="button"
              onClick={() => setIncomingOrderBanner(null)}
              aria-label="Dismiss order alert"
              className="p-1.5 rounded-full hover:bg-white/20"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary-container text-label-md font-label">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Stall Owner Controls · {STORE_CONFIG.brandName}</span>
          </span>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
            Manage Timings &amp; Item Stock
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-prose">
            Control daily opening hours (default 6:00 AM – 11:00 AM), pause stall orders when closed, and mark completed items as sold out.
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAnalyticsOpen(true)}
              aria-label={`Site visits and views: ${analytics?.uniqueVisitors || 0} visitors`}
              title="View website visitors & most seen pages"
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-container text-primary border border-primary/40 hover:bg-primary-container font-label text-label-sm shadow-xs transition-colors"
            >
              <Eye className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>
                Site Views · <strong className="font-mono tabular-nums">{analytics?.uniqueVisitors || 0}</strong> visitors
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSalesSheetOpen(true)}
              aria-label="Open Daily Sales and Profit Sheet"
              title="Open Daily Sales, Quantities, Expenses & Profit Sheet"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-sm font-bold border border-primary hover:opacity-95 shadow-xs transition-opacity"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              <span>Sales &amp; Profit Sheet</span>
            </button>

            <button
              type="button"
              onClick={() => setRestoreOpen(true)}
              aria-label={`Undo and restore deleted or reset data: ${deletedBackups?.length || 0} backups`}
              title="Recover deleted menu items, resets, reviews, feedback, or views"
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-label text-label-sm border shadow-xs transition-colors ${
                (deletedBackups?.length || 0) > 0
                  ? 'bg-accent-container text-on-accent-container border-accent/50 hover:opacity-90 font-bold'
                  : 'bg-surface-container text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary'
              }`}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>
                Undo / Restore
                {(deletedBackups?.length || 0) > 0 ? ` (${deletedBackups.length})` : ''}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) {
                  unlockNotificationAudio();
                  playIndicationSound('owner_new_delivery');
                }
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-label text-label-sm border ${
                soundEnabled
                  ? 'bg-primary-container text-on-primary-container border-primary/30'
                  : 'bg-surface-container text-on-surface-variant border-outline-variant'
              }`}
            >
              {soundEnabled ? (
                <Bell className="w-4 h-4" aria-hidden="true" />
              ) : (
                <BellOff className="w-4 h-4" aria-hidden="true" />
              )}
              <span>Sound: {soundEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={handleConfirmViewMenu}
              className="inline-flex items-center justify-center bg-accent text-on-accent px-5 py-2.5 rounded-full font-label text-label-md hover:opacity-95"
            >
              View Live Menu
            </button>
            <button
              type="button"
              onClick={handleConfirmLock}
              className="inline-flex items-center justify-center gap-1.5 bg-surface-container text-primary border border-outline-variant hover:border-primary px-4 py-2.5 rounded-full font-label text-label-md"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Lock / Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Website Mode Control: Showcase Only vs Online Ordering */}
      <div className="bg-surface-container rounded-2xl border border-outline-variant p-5 sm:p-6 shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-headline text-headline-sm text-primary">
              Website Mode (Choose How Customers Use Your Site)
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Switch anytime in 1 tap — updates immediately on every customer&apos;s phone without redeploying.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full font-label text-label-sm font-bold ${
              onlineOrderingEnabled
                ? 'bg-primary text-on-primary'
                : 'bg-error text-white'
            }`}
          >
            {onlineOrderingEnabled ? 'Online Ordering ON' : 'Offline Mode · Orders OFF'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <button
            type="button"
            onClick={() => updateTimings({ onlineOrderingEnabled: false })}
            aria-pressed={!onlineOrderingEnabled}
            className={`text-left rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all ${
              !onlineOrderingEnabled
                ? 'bg-error/10 border-4 border-error shadow-md'
                : 'bg-surface-container-low border border-outline-variant hover:border-error/60'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Store
                  className={`w-5 h-5 shrink-0 ${
                    !onlineOrderingEnabled ? 'text-error' : 'text-primary'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`font-title text-title-md font-bold ${
                    !onlineOrderingEnabled ? 'text-error' : 'text-primary'
                  }`}
                >
                  Showcase Only (No Online Orders)
                </span>
              </div>
              {!onlineOrderingEnabled && (
                <span className="px-3 py-0.5 rounded-full bg-error text-white font-label text-[11px] font-bold uppercase shrink-0">
                  Offline Mode
                </span>
              )}
            </div>
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
              Customers see your <strong>Menu, Prices, Nutrition, About Us, Timings &amp; Location</strong> only. Cart, Checkout &amp; Add-to-Cart buttons stay hidden (past orders stay visible) until you turn online ordering back ON.
            </p>
          </button>

          <button
            type="button"
            onClick={() => updateTimings({ onlineOrderingEnabled: true })}
            aria-pressed={onlineOrderingEnabled}
            className={`text-left rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all ${
              onlineOrderingEnabled
                ? 'bg-primary-container/60 border-4 border-primary shadow-md'
                : 'bg-surface-container-low border border-outline-variant hover:border-primary'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                <span className="font-title text-title-md text-primary font-bold">
                  Online Ordering Active (Take Live Orders)
                </span>
              </div>
              {onlineOrderingEnabled && (
                <span className="px-3 py-0.5 rounded-full bg-primary text-on-primary font-label text-[11px] font-bold uppercase shrink-0">
                  Live · Orders ON
                </span>
              )}
            </div>
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
              Customers can add bowls to <strong>Cart</strong>, place live <strong>2 km Local Delivery</strong> orders, and pay online via UPI or on delivery.
            </p>
          </button>
        </div>

        {onlineOrderingEnabled && !isStallOpen && (
          <div
            role="status"
            className="bg-error/10 border border-error/50 text-on-surface rounded-xl px-4 py-3 font-body text-body-sm"
          >
            <strong className="text-error">Heads up — Customers currently see &ldquo;Stall Closed&rdquo;:</strong>{' '}
            Your <strong>Online Ordering Active</strong> mode is selected, but under <strong>Opening Times</strong> below your stall is currently{' '}
            <strong>{rawIsStallOpen ? 'outside opening hours' : 'manually set to Closed'}</strong>. Flip <strong>Stall Open Switch</strong> to <strong>Open</strong> when ready to take orders!
          </div>
        )}
      </div>

      {/* Live Incoming Website Orders Board */}
      <div
        id="live-orders"
        className="bg-surface-container rounded-2xl border-2 border-primary/20 p-5 sm:p-6 shadow-sm flex flex-col gap-gutter-lg"
      >
        {!onlineOrderingEnabled && (
          <div
            role="status"
            className="bg-accent-container/45 border border-accent text-on-accent-container rounded-xl px-4 py-3 font-body text-body-sm"
          >
            <strong>Showcase Mode Is ON:</strong> New customer orders are currently paused on the website. Tap{' '}
            <strong>Online Ordering Active</strong> above whenever you&apos;re ready to start receiving orders.
          </div>
        )}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-primary" aria-hidden="true" />
              <h2 className="font-headline text-headline-sm text-primary">
                Live Incoming Orders
              </h2>
              {pendingOrdersCount > 0 && (
                <span className="px-3 py-0.5 rounded-full bg-accent text-on-accent font-label text-label-sm animate-pulse">
                  {pendingOrdersCount} New Waiting
                </span>
              )}
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              {activeOrders.length} active · {archivedOrders.length} finished · Paid/Completed Total:{' '}
              <strong className="text-primary font-mono">{formatPrice(paidRevenue)}</strong>
            </p>
          </div>

          <div className="flex flex-col gap-2 items-start md:items-end">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'active', label: `Active (${activeOrders.length})` },
                { id: 'completed', label: `History (${archivedOrders.length})` },
                { id: 'all', label: `All (${orders.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOrderTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full font-label text-label-sm transition-colors ${
                    orderTab === tab.id
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Delivery Orders Badge */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full font-label text-label-sm border bg-[#1D4ED8] text-white border-[#1D4ED8]">
                <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>2 km Delivery ({tabScopedOrders.length})</span>
              </span>
            </div>
          </div>
        </div>

        {/* Visual Color Key + Owner Sound Alert Guide */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2 text-label-sm text-on-surface-variant">
            <span className="font-semibold text-on-surface">Quick Color Guide:</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#1D4ED8] inline-block" aria-hidden="true" />
              <span><strong className="text-[#1D4ED8]">Blue</strong> = 2 km Delivery</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-accent inline-block" aria-hidden="true" />
              <span><strong className="text-accent">Blinking Card</strong> = New Pending Order</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2 text-label-sm">
            <span className="font-semibold text-primary">Owner Alert Sounds (Tap to Test):</span>
            <button
              type="button"
              onClick={() => {
                unlockNotificationAudio();
                playIndicationSound('owner_new_delivery');
              }}
              className="px-2.5 py-1 rounded-full bg-[#DBEAFE] text-[#1E3A8A] font-label text-[11px] font-semibold hover:opacity-90"
            >
              🛵 Delivery Double-Chime
            </button>
            <button
              type="button"
              onClick={() => {
                unlockNotificationAudio();
                playIndicationSound('owner_online_paid');
              }}
              className="px-2.5 py-1 rounded-full bg-accent-container text-on-accent-container font-label text-[11px] font-semibold hover:opacity-90"
            >
              💳 UPI Paid Chime
            </button>
          </div>
        </div>

        {cloudError && (
          <div
            role="alert"
            className="bg-error/10 border border-error text-error rounded-lg p-3.5 font-body text-body-sm flex flex-wrap items-center justify-between gap-2"
          >
            <span>
              <strong>Firestore Sync Notice:</strong> {cloudError}
            </span>
            <button
              type="button"
              onClick={reconnectOrders}
              className="px-3.5 py-1 rounded-full bg-primary text-on-primary font-label text-label-sm hover:opacity-95"
            >
              Retry Sync
            </button>
          </div>
        )}

        {visibleOrders.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant py-4 text-center">
            No orders in this view yet. New customer orders placed on the website appear here automatically.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
            {visibleOrders.map((order) => {
              const isDelivery = order.orderType === 'Delivery';
              const isOnlinePay = order.paymentMode === 'online';
              const hasReportedOnlinePay =
                isOnlinePay &&
                order.paymentStatus === 'customer_reported_paid' &&
                !order.isPaid;
              const isPending = order.status === 'pending';
              const waCustomerUrl = `https://wa.me/91${String(
                order.customerPhone || ''
              ).replace(/\D/g, '')}?text=${encodeURIComponent(
                `Hi ${order.customerName}, regarding your OAT STACK order #${order.orderId} (${formatPrice(order.total)}): `
              )}`;

              return (
                <article
                  key={order.orderId}
                  className={`rounded-xl border border-l-8 overflow-hidden p-4 sm:p-5 flex flex-col justify-between gap-3.5 ${
                    isDelivery ? 'border-l-[#1D4ED8]' : 'border-l-primary'
                  } ${
                    isPending
                      ? 'border-2 border-accent blink-order-pending'
                      : hasReportedOnlinePay
                        ? 'border-2 border-primary blink-order-paid'
                        : 'bg-surface-container-low border-outline-variant'
                  }`}
                >
                  <div className="flex flex-col gap-3">
                    {/* Delivery Header Strip */}
                    <div className="-mx-4 -mt-4 sm:-mx-5 sm:-mt-5 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#1D4ED8] text-white">
                      <span className="inline-flex items-center gap-2 font-label text-label-md font-bold uppercase tracking-wider">
                        <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>2 KM DELIVERY</span>
                      </span>

                      <div className="flex items-center gap-2 font-mono text-label-sm font-bold">
                        <span>#{order.orderId}</span>
                        <span className="px-2 py-0.5 rounded-full bg-white/20 text-white uppercase text-[11px]">
                          {order.status}
                        </span>
                      </div>
                    </div>

                    {/* Customer Name, Contact & Order Total */}
                    <div className="flex items-start justify-between gap-2 pt-0.5">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-body-md text-on-surface">
                          <strong className="text-primary">{order.customerName}</strong>
                          <span className="text-on-surface-variant">·</span>
                          <a
                            href={`tel:+91${order.customerPhone}`}
                            className="inline-flex items-center gap-1 font-mono text-body-sm text-primary hover:underline"
                          >
                            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                            {order.customerPhone}
                          </a>
                        </div>
                        <span className="text-label-sm text-on-surface-variant">
                          Placed at{' '}
                          {new Date(order.createdAtIso || order.createdAtMs).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-mono text-title-lg font-bold text-primary tabular-nums">
                          {formatPrice(order.total)}
                        </span>
                      </div>
                    </div>

                    {/* Crystal-Clear Payment Method & Collection Status Box */}
                    {order.isPaid ? (
                      <div className="rounded-lg border border-primary/40 bg-primary-container/60 px-3.5 py-2.5 flex items-start gap-2.5 text-body-sm text-on-primary-container">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="flex flex-col">
                          <span className="font-bold text-primary">
                            PAID ✓ · {order.collectedVia || (isOnlinePay ? 'Online UPI Verified' : 'Cash')}
                          </span>
                          {order.upiRef && (
                            <span className="font-mono text-label-sm text-primary">
                              {order.paymentApp ? `${order.paymentApp} · ` : ''}
                              UTR/Ref: {order.upiRef}
                            </span>
                          )}
                        </div>
                      </div>
                    ) : hasReportedOnlinePay ? (
                      <div
                        role="status"
                        className="bg-primary-container border-2 border-primary text-on-primary-container rounded-lg px-3.5 py-2.5 text-body-sm flex flex-col gap-1"
                      >
                        <span className="font-bold text-primary">
                          PAYMENT: ONLINE UPI — CUSTOMER REPORTED PAID!
                        </span>
                        <span className="font-mono text-label-sm text-primary">
                          {order.paymentApp ? `${order.paymentApp} · ` : ''}
                          {order.upiRef ? `UTR/Ref: ${order.upiRef}` : 'No Ref'}
                          {order.paymentReportedAtMs
                            ? ` · ${new Date(order.paymentReportedAtMs).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}`
                            : ''}
                        </span>
                        <span className="text-label-sm text-primary">
                          Check your UPI app &amp; tap &ldquo;Verify Online Paid&rdquo; below.
                        </span>
                      </div>
                    ) : isOnlinePay ? (
                      <div className="rounded-lg border border-accent/50 bg-accent-container/45 px-3.5 py-2.5 flex items-start gap-2.5 text-body-sm">
                        <QrCode className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="flex flex-col">
                          <span className="font-bold text-primary">
                            PAYMENT: ONLINE UPI · NOT PAID YET
                          </span>
                          <span className="text-label-sm text-on-accent-container">
                            {isPending
                              ? 'Accept this order first — customer will get a blinking Pay button.'
                              : `Waiting for customer to pay ${formatPrice(order.total)} via UPI QR.`}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-[#93C5FD] bg-[#EFF6FF] px-3.5 py-2.5 flex items-start gap-2.5 text-body-sm">
                        <Banknote className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="flex flex-col">
                          <span className="font-bold text-[#1E3A8A]">
                            PAYMENT: PAY ON DELIVERY · COLLECT AT DOORSTEP
                          </span>
                          <span className="text-label-sm text-[#1E40AF]">
                            Collect {formatPrice(order.total)} in Cash or UPI QR when delivering.
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Delivery Address if Delivery */}
                    {isDelivery && order.deliveryAddress && (
                      <div className="bg-[#EFF6FF] rounded-md border border-[#93C5FD] px-3 py-2 text-body-sm text-[#1E3A8A]">
                        <strong>Deliver To:</strong> {order.deliveryAddress}
                      </div>
                    )}

                    {/* Items Ordered */}
                    <div className="bg-surface-container rounded-md border border-outline-variant p-3 flex flex-col gap-2">
                      {order.items?.map((item, idx) => {
                        const isCustom = Boolean(
                          item.isCustomStack || item.productId?.startsWith('custom-')
                        );
                        return (
                          <div key={item.cartItemId || idx} className="text-body-sm">
                            <div className="font-title text-primary font-semibold">
                              {idx + 1}. {item.quantity}× {item.name}{' '}
                              {isCustom && (
                                <span className="text-label-sm bg-accent text-on-accent px-2 py-0.5 rounded-full ml-1">
                                  CUSTOM STACK
                                </span>
                              )}
                            </div>
                            {isCustom && item.customBuild ? (
                              <div className="pl-4 text-on-surface-variant text-label-sm flex flex-col gap-0.5 mt-0.5">
                                <span>A) Base: {item.customBuild.base}</span>
                                <span>B) Spread/Sweetener: {item.customBuild.spread}</span>
                                <span>
                                  C) Toppings:{' '}
                                  {item.customBuild.toppings?.length
                                    ? item.customBuild.toppings.join(', ')
                                    : 'None'}
                                </span>
                              </div>
                            ) : (
                              item.subtitle && (
                                <div className="pl-4 text-on-surface-variant text-label-sm">
                                  {item.subtitle}
                                </div>
                              )
                            )}
                          </div>
                        );
                      })}
                      {order.notes && (
                        <p className="text-label-sm text-accent font-semibold pt-1 border-t border-outline-variant">
                          Note: {order.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                    <div className="flex flex-wrap items-center gap-2">
                      {order.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(order.orderId, 'accepted')}
                            className="px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-sm font-bold blink-cta-ring hover:opacity-95"
                          >
                            Accept Order
                          </button>
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(order.orderId, 'cancelled')}
                            className="px-3.5 py-1.5 rounded-full border border-error text-error font-label text-label-sm hover:bg-error/10"
                          >
                            Cancel
                          </button>
                        </>
                      )}

                      {order.status === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.orderId, 'ready')}
                          className="px-4 py-1.5 rounded-full bg-accent text-on-accent font-label text-label-sm hover:opacity-95"
                        >
                          Mark Out / Delivering
                        </button>
                      )}

                      {order.status === 'ready' && isOnlinePay && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.orderId, 'completed')}
                          className="px-4 py-1.5 rounded-full bg-success text-on-success font-label text-label-sm hover:opacity-95"
                        >
                          Mark Completed
                        </button>
                      )}

                      {order.status === 'ready' && !isOnlinePay && (
                        <>
                          <button
                            type="button"
                            onClick={() => completeOrderWithPayment(order.orderId, 'Cash')}
                            className="px-3.5 py-1.5 rounded-full bg-success text-on-success font-label text-label-sm hover:opacity-95"
                          >
                            Complete · Cash
                          </button>
                          <button
                            type="button"
                            onClick={() => completeOrderWithPayment(order.orderId, 'Stall UPI QR')}
                            className="px-3.5 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-sm hover:opacity-95"
                          >
                            Complete · Stall UPI
                          </button>
                        </>
                      )}

                      {isOnlinePay &&
                        (order.isPaid ||
                          hasReportedOnlinePay ||
                          order.status === 'accepted' ||
                          order.status === 'ready') && (
                          <button
                            type="button"
                            onClick={() => toggleOrderPaid(order.orderId, !order.isPaid)}
                            className={`px-3.5 py-1.5 rounded-full font-label text-label-sm border ${
                              order.isPaid
                                ? 'bg-primary-container border-primary text-on-primary-container'
                                : hasReportedOnlinePay
                                  ? 'bg-primary text-on-primary border-primary font-bold blink-cta-ring'
                                  : 'bg-surface-container border-outline-variant text-on-surface-variant hover:border-primary'
                            }`}
                          >
                            {order.isPaid ? 'Paid ✓' : 'Verify Online Paid'}
                          </button>
                        )}
                    </div>

                    <a
                      href={waCustomerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:text-accent"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Grid: Timings (Left 5) + Stock (Right 7) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Opening Times & Stall Open/Closed Card */}
        <div className="lg:col-span-5 bg-surface-container rounded-xl border border-outline-variant p-6 shadow-sm flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between gap-2 pb-gutter-sm border-b border-outline-variant">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" aria-hidden="true" />
              <h2 className="font-headline text-headline-sm text-primary">
                Opening Times
              </h2>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm ${
                isStallOpen
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-error/10 text-error'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isStallOpen ? 'bg-success' : 'bg-error'
                }`}
              />
              {isStallOpen
                ? 'Open'
                : rawIsStallOpen && autoScheduleEnabled && !isWithinHours
                  ? 'Offline (After Hours)'
                  : 'Closed'}
            </span>
          </div>

          {/* Open / Closed Master Switch */}
          <div className="bg-surface-container-low rounded-lg p-4 border border-outline-variant flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="font-title text-title-md text-primary">
                Stall Open Switch
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                {rawIsStallOpen
                  ? isStallOpen
                    ? 'Stall is open & taking orders'
                    : 'Paused until opening time arrives'
                  : 'Manually closed for today'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => updateTimings({ isStallOpen: !rawIsStallOpen })}
              aria-pressed={rawIsStallOpen}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full font-label text-label-md transition-colors ${
                rawIsStallOpen
                  ? 'bg-primary text-on-primary hover:opacity-95'
                  : 'bg-error text-on-error hover:opacity-95'
              }`}
            >
              <Power className="w-4 h-4" aria-hidden="true" />
              <span>{rawIsStallOpen ? 'Open' : 'Closed'}</span>
            </button>
          </div>

          {/* Automatic Timing-Hours Enforcement Switch */}
          <div className="bg-surface-container-low rounded-lg p-4 border border-outline-variant flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="font-title text-title-md text-primary">
                Auto-Switch Offline After Closing Time
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                {autoScheduleEnabled
                  ? `Outside ${formatTime12h(openTime)} – ${formatTime12h(closeTime)}, website automatically hides Cart & online ordering and shows only Menu, Timings & Location.`
                  : 'Manual mode: website stays open even after closing time.'}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                updateTimings({ autoScheduleEnabled: !autoScheduleEnabled })
              }
              aria-pressed={autoScheduleEnabled}
              className={`px-4 py-2 rounded-full font-label text-label-sm shrink-0 transition-colors ${
                autoScheduleEnabled
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container border border-outline-variant text-on-surface-variant'
              }`}
            >
              {autoScheduleEnabled ? 'Auto: ON' : 'Auto: OFF'}
            </button>
          </div>

          {/* Daily Opening & Closing Times */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-open-time"
                className="font-label text-label-md text-on-surface"
              >
                Opening Time
              </label>
              <input
                id="admin-open-time"
                type="time"
                value={openTime}
                onChange={(e) => updateTimings({ openTime: e.target.value })}
                className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-2.5 font-mono text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-close-time"
                className="font-label text-label-md text-on-surface"
              >
                Closing Time
              </label>
              <input
                id="admin-close-time"
                type="time"
                value={closeTime}
                onChange={(e) => updateTimings({ closeTime: e.target.value })}
                className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-2.5 font-mono text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {/* Closed / Custom Notice */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="admin-closed-msg"
              className="font-label text-label-md text-on-surface"
            >
              Closed Banner Message (shown when stall is closed)
            </label>
            <input
              id="admin-closed-msg"
              type="text"
              value={closedMessage}
              onChange={(e) => updateTimings({ closedMessage: e.target.value })}
              className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-2.5 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Live Customer Display Preview */}
          <div className="bg-surface-container-low rounded-lg p-4 border border-outline-variant flex flex-col gap-1">
            <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
              Customer Badge Preview
            </span>
            <span className="font-title text-title-md text-primary">{hoursBadge}</span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {summaryHours}
            </span>
          </div>

          {/* Stall UPI QR Code & Payment Settings */}
          <div className="pt-gutter-md border-t border-outline-variant flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-primary" aria-hidden="true" />
              <h3 className="font-title text-title-md text-primary">
                Online Payment QR &amp; UPI Settings
              </h3>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Upload your UPI QR image once — customers will see it live on the payment page and can click &ldquo;I Have Paid&rdquo; to notify you here.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <label className="cursor-pointer inline-flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-full font-label text-label-sm hover:opacity-95">
                <QrCode className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>{qrImageUrl ? 'Change QR Image' : 'Upload UPI QR Image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQrFileUpload}
                  className="sr-only"
                />
              </label>

              {qrImageUrl && (
                <button
                  type="button"
                  onClick={() => updateTimings({ qrImageUrl: '' })}
                  className="text-error font-label text-label-sm hover:underline"
                >
                  Remove QR
                </button>
              )}
            </div>

            {qrImageUrl && (
              <div className="bg-surface-container-low rounded-lg border border-outline-variant p-3 self-start">
                <img
                  src={qrImageUrl}
                  alt="Uploaded UPI QR Preview"
                  className="w-28 h-28 object-contain rounded bg-white"
                />
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label
                htmlFor="admin-upi-id"
                className="font-label text-label-sm text-on-surface"
              >
                UPI ID (Optional)
              </label>
              <input
                id="admin-upi-id"
                type="text"
                value={upiId}
                onChange={(e) => updateTimings({ upiId: e.target.value })}
                placeholder="e.g. mybusiness@okaxis"
                className="rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2 font-mono text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>

        {/* Item Stock / Completed Items Card */}
        <div className="lg:col-span-7 bg-surface-container rounded-xl border border-outline-variant p-6 shadow-sm flex flex-col gap-gutter-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-gutter-sm border-b border-outline-variant">
            <div className="flex items-center gap-2">
              <Store className="w-5 h-5 text-primary" aria-hidden="true" />
              <div className="flex flex-col">
                <h2 className="font-headline text-headline-sm text-primary">
                  Menu Stock Status
                </h2>
                <span className="font-body text-body-sm text-on-surface-variant">
                  {availableCount} of {products.length} items available
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={setAllInStock}
                className="inline-flex items-center gap-1.5 bg-primary-container text-on-primary-container px-3.5 py-2 rounded-full font-label text-label-sm hover:opacity-90"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>All Available</span>
              </button>
              <button
                type="button"
                onClick={setAllSoldOut}
                className="inline-flex items-center gap-1.5 bg-accent-container text-on-accent-container px-3.5 py-2 rounded-full font-label text-label-sm hover:opacity-90"
              >
                <XCircle className="w-4 h-4" aria-hidden="true" />
                <span>All Completed</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col divide-y divide-outline-variant">
            {products.map((product) => {
              const soldOut = soldOutIds.includes(product.id);
              return (
                <div
                  key={product.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={product.image}
                      alt={product.name}
                      className={`w-14 h-14 rounded-md object-cover shrink-0 border border-outline-variant ${
                        soldOut ? 'opacity-50 grayscale' : ''
                      }`}
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-primary truncate">
                        {product.name}
                      </span>
                      {quickPriceEditId === product.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const nextPrice = Math.max(0, Number(quickPriceDraft) || 0);
                            saveProduct({ ...product, price: nextPrice });
                            setQuickPriceEditId(null);
                          }}
                          className="flex items-center gap-1.5 mt-1"
                        >
                          <span className="font-mono text-body-sm text-primary">₹</span>
                          <input
                            type="number"
                            min={0}
                            value={quickPriceDraft}
                            onChange={(e) => setQuickPriceDraft(e.target.value)}
                            className="w-20 rounded border border-primary bg-surface-container-low px-2 py-0.5 font-mono text-body-sm text-primary"
                            autoFocus
                          />
                          <button
                            type="submit"
                            className="px-2.5 py-0.5 rounded-full bg-primary text-on-primary font-label text-[11px]"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setQuickPriceEditId(null)}
                            className="px-2 py-0.5 rounded-full border border-outline-variant font-label text-[11px]"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-body-sm text-on-surface-variant tabular-nums">
                            {formatPrice(product.price)} · {product.category}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setQuickPriceEditId(product.id);
                              setQuickPriceDraft(String(product.price));
                            }}
                            className="font-label text-[11px] text-primary underline hover:text-accent"
                          >
                            Edit ₹ Price
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleProductStock(product.id)}
                    aria-pressed={soldOut}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full font-label text-label-md shrink-0 transition-colors ${
                      soldOut
                        ? 'bg-error/10 text-error border border-error hover:bg-error hover:text-on-error'
                        : 'bg-primary text-on-primary hover:opacity-95'
                    }`}
                  >
                    {soldOut ? (
                      <>
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Completed · Tap to Restock</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-accent" aria-hidden="true" />
                        <span>Available · Mark Completed</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Footer Utilities */}
          <div className="pt-gutter-md border-t border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="font-body text-label-sm text-on-surface-variant max-w-md">
              Changes apply immediately in this browser. Copy settings to update{' '}
              <code className="font-mono">src/data/products.js</code> when publishing globally.
            </p>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyConfig}
                className="inline-flex items-center gap-1.5 bg-surface-container text-primary border border-primary px-4 py-2 rounded-full font-label text-label-sm hover:bg-primary-container"
              >
                {copiedConfig ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy Settings</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={resetStoreSettings}
                className="inline-flex items-center gap-1.5 bg-surface-container-low text-on-surface border border-outline-variant px-4 py-2 rounded-full font-label text-label-sm hover:border-primary"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset Defaults</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Editable Settings & Menu Zone (Tracks unsaved edits so incoming orders warn before jumping) */}
      <div
        className="flex flex-col gap-gutter-xl"
        onInputCapture={() => setHasUnsavedEdit(true)}
        onSubmitCapture={() => {
          setHasUnsavedEdit(false);
          setIncomingOrderBanner((prev) =>
            prev
              ? {
                  ...prev,
                  detail: 'Changes saved! Tap "Jump to Live Orders" to handle the incoming order.',
                }
              : null
          );
        }}
      >
        {/* Brand, Logo, WhatsApp, Instagram & Photos */}
        <AdminBrandSettings />

        {/* Exact Stall Location & Map Picker */}
        <AdminStallMapPicker />

        {/* Live Menu & Custom Stack Ingredients Editor */}
        <AdminMenuEditor />
      </div>

      {/* Private Customer Feedback (Stall Owner Only) */}
      <div className="bg-surface-container rounded-xl border border-outline-variant p-6 shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-gutter-sm border-b border-outline-variant">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <h2 className="font-headline text-headline-sm text-primary">
                Private Customer Feedback (Owner Only)
              </h2>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              {feedbackList.length} total messages · {unreadFeedbackCount} unread · Never shown publicly on the website
            </p>
          </div>
        </div>

        {feedbackList.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            No private customer feedback messages yet. Customers can submit private feedback from Contact &amp; Location.
          </p>
        ) : (
          <div className="divide-y divide-outline-variant">
            {feedbackList.map((fb) => (
              <div
                key={fb.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {!fb.read && (
                      <span className="font-label text-label-sm bg-accent text-on-accent px-2 py-0.5 rounded-full">
                        New
                      </span>
                    )}
                    <span className="font-title text-title-md text-primary">
                      {fb.name}
                    </span>
                    <span className="font-label text-label-sm text-on-primary-container bg-primary-container px-2.5 py-0.5 rounded-full">
                      {fb.topic}
                    </span>
                    {fb.contact && (
                      <span className="font-mono text-label-sm text-on-surface-variant">
                        {fb.contact}
                      </span>
                    )}
                    <span className="font-mono text-label-sm text-outline">
                      {new Date(fb.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface text-pretty">
                    {fb.message}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-start">
                  {!fb.read && (
                    <button
                      type="button"
                      onClick={() => markFeedbackRead(fb.id)}
                      className="inline-flex items-center gap-1 text-primary hover:opacity-80 font-label text-label-sm"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Mark Read</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteFeedback(fb.id)}
                    className="inline-flex items-center gap-1 text-error hover:opacity-80 font-label text-label-sm"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Public Customer Reviews Moderation */}
      <div className="bg-surface-container rounded-xl border border-outline-variant p-6 shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-gutter-sm border-b border-outline-variant">
          <div className="flex flex-col">
            <h2 className="font-headline text-headline-sm text-primary">
              Public Customer Reviews
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {overallStats.count} public reviews · Average {overallStats.average || 0}/5 stars
            </p>
          </div>
          <button
            type="button"
            onClick={resetReviews}
            className="inline-flex items-center gap-1.5 bg-surface-container-low text-on-surface border border-outline-variant px-4 py-2 rounded-full font-label text-label-sm hover:border-primary self-start sm:self-auto"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset Reviews</span>
          </button>
        </div>

        {reviews.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            No customer reviews yet.
          </p>
        ) : (
          <div className="divide-y divide-outline-variant">
            {reviews.map((rev) => {
              const names = getReviewProductNames(rev, products);
              const highlights = getReviewHighlights(rev);
              return (
                <div
                  key={rev.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StarRating value={rev.rating} size="sm" />
                      <span className="font-title text-title-md text-primary">
                        {rev.author}
                      </span>
                      {names.map((name) => (
                        <span
                          key={name}
                          className="font-label text-label-sm text-on-primary-container bg-primary-container px-2.5 py-0.5 rounded-full"
                        >
                          {name}
                        </span>
                      ))}
                      {highlights.map((tag) => (
                        <span
                          key={tag}
                          className="font-label text-label-sm text-on-accent-container bg-accent-container px-2.5 py-0.5 rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteReview(rev.id)}
                    className="inline-flex items-center gap-1.5 text-error hover:opacity-80 font-label text-label-sm shrink-0 self-start sm:self-center"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {restoreToast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-primary text-on-primary px-5 py-3 rounded-full shadow-xl font-label text-label-md flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{restoreToast}</span>
        </div>
      )}

      <AdminAnalyticsModal
        isOpen={analyticsOpen}
        onClose={() => setAnalyticsOpen(false)}
      />
      <AdminSalesSheetModal
        isOpen={salesSheetOpen}
        onClose={() => setSalesSheetOpen(false)}
      />
      <AdminRestoreModal
        isOpen={restoreOpen}
        onClose={() => setRestoreOpen(false)}
        onRestored={(msg) => {
          setRestoreToast(msg);
          setTimeout(() => setRestoreToast(''), 4000);
        }}
      />
    </section>
  );
}
