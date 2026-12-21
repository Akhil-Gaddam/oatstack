import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  MapPin,
  MessageCircle,
  QrCode,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react';
import MapAddressPicker from '../components/MapAddressPicker';
import ShowcaseNoticeCard from '../components/ShowcaseNoticeCard';
import { useCart } from '../context/CartContext';
import { useOrders } from '../context/OrderContext';
import { useStore } from '../context/StoreContext';
import { STORE_CONFIG, formatPrice } from '../data/products';
import {
  checkStallDeliveryRadius,
  extractSixDigitPinCode,
  reverseGeocodeCoords,
  searchAddressSuggestions,
  verifyTypedAddressDistance,
} from '../utils/distance';
import {
  formatWhatsAppOrderMessage,
  openWhatsAppChat,
} from '../utils/whatsapp';
import { isValidPersonName, isValidTenDigitNumber } from '../utils/validation';

const DELIVERY_INSTRUCTION_PRESETS = [
  'Drop at door',
  'Give to gate / security',
  "Don't ring bell",
  'Call on arrival',
];

export default function Checkout() {
  const navigate = useNavigate();
  const { items, subtotal, packagingFee, clearCart } = useCart();
  const { placeDirectOrder } = useOrders();
  const {
    isStallOpen,
    closedMessage,
    summaryHours,
    isProductSoldOut,
    isOrderingActive,
    stallLocation,
    brandProfile,
    identifyVisitor,
  } = useStore();

  const hasSoldOutItems = items.some(
    (item) => !item.productId?.startsWith('custom-') && isProductSoldOut(item.productId)
  );
  const orderingBlocked = !isStallOpen || !isOrderingActive || hasSoldOutItems;

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState('Pickup');
  const [paymentMode, setPaymentMode] = useState('online');
  const [doorNumber, setDoorNumber] = useState('');
  const [blockFloor, setBlockFloor] = useState('');
  const [buildingName, setBuildingName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [addressSearch, setAddressSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [outOfZoneMatches, setOutOfZoneMatches] = useState([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [selectedCoords, setSelectedCoords] = useState(null);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [withinDeliveryRadius, setWithinDeliveryRadius] = useState(false);
  const [gpsCheck, setGpsCheck] = useState({ status: 'idle', distanceKm: null, message: '' });
  const [addressCheck, setAddressCheck] = useState({
    status: 'idle',
    distanceKm: null,
    message: '',
    lockedPin: null,
  });
  const [notes, setNotes] = useState('');

  // Live e-commerce style address suggestions strictly within 2 km of live stall coordinates
  useEffect(() => {
    if (orderType !== 'Delivery') {
      setSuggestions([]);
      setOutOfZoneMatches([]);
      return undefined;
    }
    const q = addressSearch.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setOutOfZoneMatches([]);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSuggestionsLoading(true);
      try {
        const res = await searchAddressSuggestions(q, controller.signal, stallLocation);
        setSuggestions(Array.isArray(res?.inRadius) ? res.inRadius : []);
        setOutOfZoneMatches(Array.isArray(res?.outOfRadius) ? res.outOfRadius : []);
      } catch (err) {
        if (err?.name !== 'AbortError') {
          setSuggestions([]);
          setOutOfZoneMatches([]);
        }
      } finally {
        setSuggestionsLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [addressSearch, orderType, stallLocation]);

  // Verify manually typed full address ONLY once a 6-digit PIN code is entered
  useEffect(() => {
    if (orderType !== 'Delivery') {
      setAddressCheck({ status: 'idle', distanceKm: null, message: '', lockedPin: null });
      return undefined;
    }

    const trimmed = deliveryAddress.trim();
    if (trimmed.length < 6) {
      setAddressCheck({ status: 'idle', distanceKm: null, message: '', lockedPin: null });
      return undefined;
    }

    const currentPin = extractSixDigitPinCode(trimmed);
    // Keep map-pinned or suggestion-selected verification intact while customer prepends flat/door no.
    if (addressCheck.lockedPin && currentPin === addressCheck.lockedPin) {
      return undefined;
    }

    if (!currentPin) {
      setAddressCheck({
        status: 'needs_pincode',
        distanceKm: null,
        lockedPin: null,
        message:
          'Enter your full address with a 6-digit PIN code (or select a suggestion / Choose on Map) before we check distance.',
      });
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setAddressCheck((prev) => ({
        ...prev,
        status: 'loading',
        lockedPin: null,
        message: `Checking distance for PIN ${currentPin}...`,
      }));
      try {
        const result = await verifyTypedAddressDistance(
          trimmed,
          controller.signal,
          stallLocation
        );
        setAddressCheck({ ...result, lockedPin: null });
        if (result.status === 'inside') {
          setWithinDeliveryRadius(true);
          setErrors((prev) => ({ ...prev, withinDeliveryRadius: undefined }));
        } else if (result.status === 'outside') {
          setWithinDeliveryRadius(false);
        }
      } catch (err) {
        if (err?.name !== 'AbortError') {
          setAddressCheck({
            status: 'unverified',
            distanceKm: null,
            message: '',
            lockedPin: null,
          });
        }
      }
    }, 650);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [deliveryAddress, orderType, addressCheck.lockedPin, stallLocation]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const deliveryFee = orderType === 'Delivery' ? STORE_CONFIG.deliveryFee : 0;
  const grandTotal = subtotal + packagingFee + deliveryFee;

  const validateForm = () => {
    const nextErrors = {};
    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();

    if (!trimmedName) {
      nextErrors.customerName = 'Please enter your name.';
    } else if (!isValidPersonName(trimmedName)) {
      nextErrors.customerName =
        'Invalid name. Please enter a valid name using letters only.';
    }

    if (!trimmedPhone) {
      nextErrors.customerPhone = 'Please enter your mobile number.';
    } else if (!isValidTenDigitNumber(trimmedPhone)) {
      nextErrors.customerPhone =
        'Invalid number. Please enter a valid 10-digit numeric mobile number.';
    }

    if (orderType === 'Delivery') {
      if (!doorNumber.trim()) {
        nextErrors.doorNumber = 'Enter exact Door / Flat / House number for the rider.';
      }
      if (!blockFloor.trim()) {
        nextErrors.blockFloor = 'Enter Block, Floor, or Wing (or "Ground Floor").';
      }
      if (!buildingName.trim()) {
        nextErrors.buildingName = 'Enter Building, Apartment, or Office name.';
      }
      const trimmedAddress = deliveryAddress.trim();
      const pinCode = extractSixDigitPinCode(trimmedAddress);
      if (trimmedAddress.length < 10 || !pinCode) {
        nextErrors.deliveryAddress =
          'Please select a 2 km area suggestion, Choose on Map, or enter your full street + 6-digit PIN code.';
      }
      if (gpsCheck.status === 'outside') {
        nextErrors.withinDeliveryRadius = `Your GPS location is ${gpsCheck.distanceKm} km away (outside our ${STORE_CONFIG.deliveryRadiusKm} km delivery radius). Please select Stall Pickup instead.`;
      } else if (addressCheck.status === 'outside') {
        nextErrors.deliveryAddress = addressCheck.message;
      } else if (!withinDeliveryRadius) {
        nextErrors.withinDeliveryRadius = `Please confirm your address is within ${STORE_CONFIG.deliveryRadiusKm} km of our stall.`;
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSelectSuggestion = (item) => {
    setSuggestionsOpen(false);
    setAddressSearch('');
    setSelectedCoords({ lat: item.lat, lng: item.lng });
    setDeliveryAddress(item.label);
    const pin = item.postcode || extractSixDigitPinCode(item.label) || null;
    setErrors((prev) => ({ ...prev, deliveryAddress: undefined }));

    if (item.withinRadius) {
      setWithinDeliveryRadius(true);
      setErrors((prev) => ({ ...prev, withinDeliveryRadius: undefined }));
      setAddressCheck({
        status: 'inside',
        distanceKm: item.distanceKm,
        lockedPin: pin,
        message: `Selected spot is ${item.distanceKm} km from ${stallLocation.stallName} — eligible for delivery! Fill Door, Block & Building below.`,
      });
    } else if (item.isBroadArea && item.distanceKm <= Number(STORE_CONFIG.deliveryRadiusKm) + 1.2) {
      setAddressCheck({
        status: 'borderline',
        distanceKm: item.distanceKm,
        lockedPin: pin,
        message: `Selected area spans ~${item.distanceKm} km around our stall. Use "Choose on Map" or GPS to confirm your exact building is within 2 km.`,
      });
    } else {
      setWithinDeliveryRadius(false);
      setAddressCheck({
        status: 'outside',
        distanceKm: item.distanceKm,
        lockedPin: pin,
        message: `Selected location is ~${item.distanceKm} km away — outside our ${STORE_CONFIG.deliveryRadiusKm} km delivery radius from ${stallLocation.stallName}.`,
      });
    }
  };

  const handleConfirmMapLocation = (pinState) => {
    setMapPickerOpen(false);
    setSelectedCoords({ lat: pinState.lat, lng: pinState.lng });
    setDeliveryAddress(pinState.addressText);
    const pin = extractSixDigitPinCode(pinState.addressText) || '500032';
    setWithinDeliveryRadius(true);
    setErrors((prev) => ({
      ...prev,
      deliveryAddress: undefined,
      withinDeliveryRadius: undefined,
    }));
    setAddressCheck({
      status: 'inside',
      distanceKm: pinState.distanceKm,
      lockedPin: pin,
      message: `Map pin confirmed (${pinState.distanceKm} km from stall — within 2 km). Add flat/door no. at the start if needed.`,
    });
  };

  const handleCheckGpsDistance = () => {
    if (!navigator?.geolocation) {
      setGpsCheck({
        status: 'error',
        distanceKm: null,
        message: 'GPS location is unavailable on this browser. Please use "Choose on Map" or enter your full address + PIN.',
      });
      return;
    }

    setGpsCheck({ status: 'loading', distanceKm: null, message: 'Checking your distance...' });
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const { distanceKm, maxKm, withinRadius } = checkStallDeliveryRadius(
          latitude,
          longitude,
          stallLocation
        );
        setSelectedCoords({ lat: latitude, lng: longitude });
        if (withinRadius) {
          setWithinDeliveryRadius(true);
          setErrors((prev) => ({ ...prev, withinDeliveryRadius: undefined }));
          setGpsCheck({
            status: 'inside',
            distanceKm,
            message: `You are ${distanceKm} km from ${stallLocation.stallName} — eligible for delivery (within ${maxKm} km)!`,
          });
          if (!deliveryAddress.trim()) {
            const geo = await reverseGeocodeCoords(latitude, longitude, undefined, stallLocation);
            setDeliveryAddress(geo.addressText);
            setAddressCheck({
              status: 'inside',
              distanceKm,
              lockedPin: geo.postcode || extractSixDigitPinCode(geo.addressText),
              message: `GPS address filled (${distanceKm} km from stall). Complete Door, Block & Building below.`,
            });
          }
        } else {
          setWithinDeliveryRadius(false);
          setGpsCheck({
            status: 'outside',
            distanceKm,
            message: `You are ${distanceKm} km away — outside our ${maxKm} km delivery radius.`,
          });
        }
      },
      () => {
        setGpsCheck({
          status: 'error',
          distanceKm: null,
          message: 'Location permission denied. Please use "Choose on Map" or enter your full address + PIN.',
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const buildFormattedDeliveryAddress = () => {
    if (orderType !== 'Delivery') return '';
    return `Door/Flat: ${doorNumber.trim()} | Block/Floor: ${blockFloor.trim()} | Building: ${buildingName.trim()} | Area: ${deliveryAddress.trim()}`;
  };

  const handleToggleInstructionPreset = (preset) => {
    setNotes((prev) => {
      const parts = prev
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      const exists = parts.some((p) => p.toLowerCase() === preset.toLowerCase());
      if (exists) {
        return parts.filter((p) => p.toLowerCase() !== preset.toLowerCase()).join(', ');
      }
      return [...parts, preset].join(', ');
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (items.length === 0 || orderingBlocked || submitting) return;
    if (!validateForm()) return;

    setSubmitting(true);
    setSubmitError('');

    try {
      const created = await placeDirectOrder({
        customerName,
        customerPhone,
        orderType,
        paymentMode,
        deliveryAddress: buildFormattedDeliveryAddress(),
        notes,
        items,
        subtotal,
        packagingFee,
        deliveryFee,
        total: grandTotal,
      });

      identifyVisitor?.({ name: customerName, phone: customerPhone });
      clearCart();
      navigate(`/orders?new=${encodeURIComponent(created.orderId)}`);
    } catch (err) {
      setSubmitError(
        err?.message ||
          'Could not submit order to the live stall database. Please check internet connection or send via WhatsApp below.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFallbackWhatsApp = () => {
    const formattedMessage = formatWhatsAppOrderMessage({
      customerName,
      customerPhone,
      orderType,
      paymentMode,
      deliveryAddress: buildFormattedDeliveryAddress(),
      notes,
      items,
      subtotal,
      packagingFee,
      deliveryFee,
      total: grandTotal,
    });
    openWhatsAppChat(formattedMessage, brandProfile.whatsappNumber);
  };

  if (!isOrderingActive) {
    return <ShowcaseNoticeCard title="Online Checkout Is Paused Right Now" />;
  }

  if (items.length === 0) {
    return (
      <section className="max-w-7xl mx-auto px-page-margin py-section-lg">
        <div className="bg-surface-container rounded-xl border border-outline-variant p-8 sm:p-12 text-center flex flex-col items-center gap-gutter-md">
          <span
            className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-surface-container-low text-primary"
            aria-hidden="true"
          >
            <ShoppingBag className="w-7 h-7" />
          </span>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
            Your Cart Is Empty
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-prose">
            Add at least one fresh oat bowl or add-on before proceeding to checkout.
          </p>
          <Link
            to="/menu"
            className="inline-flex items-center justify-center bg-accent text-on-accent px-7 py-3.5 rounded-full font-label text-label-lg hover:opacity-95"
          >
            Explore Menu
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div>
      <section className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-section-lg">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">
              Step 2 of 2 · Direct Order Checkout
            </span>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
              Complete Your Order
            </h1>
          </div>

          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:text-accent transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Edit Cart</span>
          </Link>
        </div>

        {/* Checkout Grid */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 items-start gap-gutter-xl"
        >
          {/* Left Column: Customer & Fulfillment Details */}
          <div className="lg:col-span-7 bg-surface-container rounded-xl border border-outline-variant p-6 sm:p-8 shadow-sm flex flex-col gap-gutter-lg">
            <h2 className="font-headline text-headline-sm text-primary">Customer Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="customer-name"
                  className="font-label text-label-md text-on-surface"
                >
                  Customer Name *
                </label>
                <input
                  id="customer-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (errors.customerName) {
                      setErrors((prev) => ({ ...prev, customerName: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.customerName)}
                  aria-describedby={errors.customerName ? 'error-customer-name' : undefined}
                  placeholder="e.g. Aarav Sharma"
                  className={`rounded-md border px-4 py-3 font-body text-body-md text-on-surface bg-surface-container-low focus:outline-none focus:ring-2 ${
                    errors.customerName
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                />
                {errors.customerName && (
                  <p id="error-customer-name" role="alert" className="text-body-sm text-error">
                    {errors.customerName}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="customer-phone"
                  className="font-label text-label-md text-on-surface"
                >
                  Mobile Number *
                </label>
                <input
                  id="customer-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    if (errors.customerPhone) {
                      setErrors((prev) => ({ ...prev, customerPhone: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.customerPhone)}
                  aria-describedby={errors.customerPhone ? 'error-customer-phone' : undefined}
                  placeholder="e.g. 9876543210"
                  className={`rounded-md border px-4 py-3 font-body text-body-md text-on-surface bg-surface-container-low focus:outline-none focus:ring-2 ${
                    errors.customerPhone
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                />
                {errors.customerPhone && (
                  <p id="error-customer-phone" role="alert" className="text-body-sm text-error">
                    {errors.customerPhone}
                  </p>
                )}
              </div>
            </div>

            {/* Order Type: Pickup or Delivery */}
            <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Order Type *</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <button
                  type="button"
                  onClick={() => {
                    setOrderType('Pickup');
                    setWithinDeliveryRadius(false);
                    setGpsCheck({ status: 'idle', distanceKm: null, message: '' });
                    setErrors((prev) => ({
                      ...prev,
                      deliveryAddress: undefined,
                      withinDeliveryRadius: undefined,
                    }));
                  }}
                  aria-pressed={orderType === 'Pickup'}
                  className={`text-left rounded-lg p-4 flex items-start gap-3 transition-colors duration-state-change ${
                    orderType === 'Pickup'
                      ? 'bg-primary-container/40 border-2 border-primary'
                      : 'bg-surface-container-low border border-outline-variant hover:border-primary'
                  }`}
                >
                  <Store className="w-5 h-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="flex flex-col">
                    <span className="font-title text-title-md text-primary">Stall Pickup</span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Free · Ready in ~10 mins
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setOrderType('Delivery')}
                  aria-pressed={orderType === 'Delivery'}
                  className={`text-left rounded-lg p-4 flex items-start gap-3 transition-colors duration-state-change ${
                    orderType === 'Delivery'
                      ? 'bg-primary-container/40 border-2 border-primary'
                      : 'bg-surface-container-low border border-outline-variant hover:border-primary'
                  }`}
                >
                  <Truck className="w-5 h-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="flex flex-col">
                    <span className="font-title text-title-md text-primary">
                      Local Delivery (Within {STORE_CONFIG.deliveryRadiusKm} km)
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Only within {STORE_CONFIG.deliveryRadiusKm} km of stall · +{formatPrice(STORE_CONFIG.deliveryFee)}
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* Delivery Address (Shown when Delivery is selected) */}
            {orderType === 'Delivery' && (
              <div className="flex flex-col gap-3">
                <div className="bg-accent-container/40 border border-accent/40 rounded-lg p-3.5 font-body text-body-sm text-on-accent-container flex flex-col gap-2">
                  <div>
                    <strong>Delivery Zone Notice:</strong> Delivery is available strictly within a{' '}
                    <strong>{STORE_CONFIG.deliveryRadiusKm} km radius</strong> of{' '}
                    {stallLocation.stallName} ({stallLocation.deliveryCoverageAreas}).
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMapPickerOpen(true)}
                      className="inline-flex items-center gap-1.5 bg-accent text-on-accent px-4 py-1.5 rounded-full font-label text-label-sm hover:opacity-95 shadow-sm"
                    >
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Choose on Map</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCheckGpsDistance}
                      disabled={gpsCheck.status === 'loading'}
                      className="inline-flex items-center gap-1.5 bg-primary text-on-primary px-3.5 py-1.5 rounded-full font-label text-label-sm hover:opacity-95 disabled:opacity-60"
                    >
                      <MapPin className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                      <span>
                        {gpsCheck.status === 'loading'
                          ? 'Checking Distance...'
                          : 'Check My Distance (GPS)'}
                      </span>
                    </button>
                  </div>

                  {gpsCheck.status === 'inside' && (
                    <p role="status" className="text-label-md text-primary font-semibold">
                      ✓ {gpsCheck.message}
                    </p>
                  )}
                  {gpsCheck.status === 'outside' && (
                    <div role="alert" className="flex flex-wrap items-center gap-2 text-error font-semibold">
                      <span>✗ {gpsCheck.message}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOrderType('Pickup');
                          setWithinDeliveryRadius(false);
                          setGpsCheck({ status: 'idle', distanceKm: null, message: '' });
                          setErrors((prev) => ({
                            ...prev,
                            deliveryAddress: undefined,
                            withinDeliveryRadius: undefined,
                          }));
                        }}
                        className="underline text-primary font-label text-label-sm"
                      >
                        Switch to Free Stall Pickup
                      </button>
                    </div>
                  )}
                  {gpsCheck.status === 'error' && (
                    <p role="status" className="text-label-sm text-on-surface-variant">
                      {gpsCheck.message}
                    </p>
                  )}
                </div>

                {/* E-Commerce Address Search & Suggestions */}
                <div className="flex flex-col gap-1.5 relative">
                  <label
                    htmlFor="delivery-address-search"
                    className="font-label text-label-md text-on-surface"
                  >
                    Search Your Area / Landmark / PIN Code (Quick Select)
                  </label>
                  <div className="relative">
                    <Search
                      className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="delivery-address-search"
                      type="search"
                      value={addressSearch}
                      onFocus={() => setSuggestionsOpen(true)}
                      onChange={(e) => {
                        setAddressSearch(e.target.value);
                        setSuggestionsOpen(true);
                      }}
                      placeholder="Type area, landmark, or PIN (e.g. TSIIC, Raidurg, 500032)..."
                      className="w-full rounded-md border border-outline-variant bg-surface-container-low pl-10 pr-4 py-2.5 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {suggestionsOpen && addressSearch.trim().length >= 2 && (
                    <div className="bg-surface-container rounded-lg border border-outline-variant shadow-md divide-y divide-outline-variant max-h-60 overflow-y-auto z-20">
                      {suggestionsLoading && suggestions.length === 0 ? (
                        <div className="p-3 font-body text-body-sm text-on-surface-variant">
                          Searching nearby 2 km addresses...
                        </div>
                      ) : suggestions.length === 0 ? (
                        <div className="p-3 font-body text-body-sm text-on-surface-variant flex flex-col gap-2">
                          {outOfZoneMatches.length > 0 ? (
                            <>
                              <span className="text-error font-semibold">
                                &ldquo;{outOfZoneMatches[0].label}&rdquo; is ~{outOfZoneMatches[0].distanceKm} km away — only addresses within {STORE_CONFIG.deliveryRadiusKm} km of {stallLocation.stallName} are shown here.
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setOrderType('Pickup');
                                  setSuggestionsOpen(false);
                                }}
                                className="self-start underline text-primary font-label text-label-sm"
                              >
                                Switch to Free Stall Pickup
                              </button>
                            </>
                          ) : (
                            <span>
                              No matching addresses within {STORE_CONFIG.deliveryRadiusKm} km — use <strong>Choose on Map</strong> or type your street &amp; PIN below.
                            </span>
                          )}
                        </div>
                      ) : (
                        suggestions.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectSuggestion(item)}
                            className="w-full text-left px-3.5 py-2.5 hover:bg-surface-container-low flex items-start justify-between gap-3 transition-colors"
                          >
                            <span className="font-body text-body-sm text-on-surface text-pretty">
                              {item.label}
                            </span>
                            <span className="shrink-0 font-mono text-label-sm px-2 py-0.5 rounded-full tabular-nums bg-primary-container text-on-primary-container">
                              {item.distanceKm} km
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Exact Rider-Ready Structured Address Inputs */}
                <div className="bg-surface-container-low rounded-lg border border-outline-variant p-4 flex flex-col gap-3">
                  <span className="font-label text-label-sm text-primary font-bold uppercase tracking-wider">
                    Exact Location for Quick Rider Drop-Off *
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="door-number" className="font-label text-label-sm text-on-surface">
                        Door / Flat / House No. *
                      </label>
                      <input
                        id="door-number"
                        type="text"
                        required
                        value={doorNumber}
                        onChange={(e) => {
                          setDoorNumber(e.target.value);
                          if (errors.doorNumber) {
                            setErrors((prev) => ({ ...prev, doorNumber: undefined }));
                          }
                        }}
                        placeholder="e.g. Flat 304 / H.No 12"
                        className={`rounded-md border px-3 py-2 font-body text-body-sm text-on-surface bg-surface-container focus:outline-none focus:ring-2 ${
                          errors.doorNumber
                            ? 'border-error focus:ring-error/20'
                            : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                        }`}
                      />
                      {errors.doorNumber && (
                        <p role="alert" className="text-label-sm text-error">
                          {errors.doorNumber}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <label htmlFor="block-floor" className="font-label text-label-sm text-on-surface">
                        Block / Floor / Wing *
                      </label>
                      <input
                        id="block-floor"
                        type="text"
                        required
                        value={blockFloor}
                        onChange={(e) => {
                          setBlockFloor(e.target.value);
                          if (errors.blockFloor) {
                            setErrors((prev) => ({ ...prev, blockFloor: undefined }));
                          }
                        }}
                        placeholder="e.g. Block B, 3rd Floor"
                        className={`rounded-md border px-3 py-2 font-body text-body-sm text-on-surface bg-surface-container focus:outline-none focus:ring-2 ${
                          errors.blockFloor
                            ? 'border-error focus:ring-error/20'
                            : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                        }`}
                      />
                      {errors.blockFloor && (
                        <p role="alert" className="text-label-sm text-error">
                          {errors.blockFloor}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2 flex flex-col gap-1">
                      <label htmlFor="building-name" className="font-label text-label-sm text-on-surface">
                        Building / Apartment / Company Name *
                      </label>
                      <input
                        id="building-name"
                        type="text"
                        required
                        value={buildingName}
                        onChange={(e) => {
                          setBuildingName(e.target.value);
                          if (errors.buildingName) {
                            setErrors((prev) => ({ ...prev, buildingName: undefined }));
                          }
                        }}
                        placeholder="e.g. Skyview Tower / Sai Residency"
                        className={`rounded-md border px-3 py-2 font-body text-body-sm text-on-surface bg-surface-container focus:outline-none focus:ring-2 ${
                          errors.buildingName
                            ? 'border-error focus:ring-error/20'
                            : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                        }`}
                      />
                      {errors.buildingName && (
                        <p role="alert" className="text-label-sm text-error">
                          {errors.buildingName}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="delivery-address"
                    className="font-label text-label-md text-on-surface"
                  >
                    Verified Street / Landmark &amp; 6-Digit PIN Code *
                  </label>
                  <textarea
                    id="delivery-address"
                    rows={3}
                    value={deliveryAddress}
                    onChange={(e) => {
                      setDeliveryAddress(e.target.value);
                      if (errors.deliveryAddress) {
                        setErrors((prev) => ({ ...prev, deliveryAddress: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(errors.deliveryAddress)}
                    aria-describedby={
                      errors.deliveryAddress ? 'error-delivery-address' : undefined
                    }
                    placeholder="Flat / Door No., Building, Street, Landmark, Hyderabad PIN (e.g. 500032)"
                    className={`rounded-md border px-4 py-3 font-body text-body-md text-on-surface bg-surface-container-low focus:outline-none focus:ring-2 ${
                      errors.deliveryAddress
                        ? 'border-error focus:border-error focus:ring-error/20'
                        : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                    }`}
                  />
                  {errors.deliveryAddress && (
                    <p
                      id="error-delivery-address"
                      role="alert"
                      className="text-body-sm text-error"
                    >
                      {errors.deliveryAddress}
                    </p>
                  )}

                  {addressCheck.status === 'needs_pincode' && (
                    <p className="text-label-sm text-on-surface-variant">
                      {addressCheck.message}
                    </p>
                  )}
                  {addressCheck.status === 'loading' && (
                    <p className="text-label-sm text-on-surface-variant">
                      {addressCheck.message}
                    </p>
                  )}
                  {addressCheck.status === 'inside' && (
                    <p role="status" className="text-label-sm text-primary font-semibold">
                      ✓ {addressCheck.message}
                    </p>
                  )}
                  {addressCheck.status === 'borderline' && (
                    <p role="status" className="text-label-sm text-on-accent-container bg-accent-container/40 rounded-md px-3 py-2">
                      {addressCheck.message}
                    </p>
                  )}
                  {addressCheck.status === 'unverified' && (
                    <p className="text-label-sm text-on-surface-variant">
                      {addressCheck.message}
                    </p>
                  )}
                  {addressCheck.status === 'outside' && (
                    <div
                      role="alert"
                      className="bg-error/10 border border-error rounded-md px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-body-sm text-error font-semibold"
                    >
                      <span>✗ {addressCheck.message}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOrderType('Pickup');
                          setWithinDeliveryRadius(false);
                          setGpsCheck({ status: 'idle', distanceKm: null, message: '' });
                          setAddressCheck({ status: 'idle', distanceKm: null, message: '' });
                          setErrors((prev) => ({
                            ...prev,
                            deliveryAddress: undefined,
                            withinDeliveryRadius: undefined,
                          }));
                        }}
                        className="underline text-primary font-label text-label-sm"
                      >
                        Switch to Free Stall Pickup
                      </button>
                    </div>
                  )}
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={withinDeliveryRadius}
                    onChange={(e) => {
                      setWithinDeliveryRadius(e.target.checked);
                      if (errors.withinDeliveryRadius) {
                        setErrors((prev) => ({
                          ...prev,
                          withinDeliveryRadius: undefined,
                        }));
                      }
                    }}
                    className="mt-1 w-4 h-4 accent-primary rounded"
                  />
                  <span className="font-body text-body-sm text-on-surface">
                    I confirm my delivery location is within{' '}
                    <strong>{STORE_CONFIG.deliveryRadiusKm} km</strong> of the OAT STACK stall. *
                  </span>
                </label>
                {errors.withinDeliveryRadius && (
                  <p role="alert" className="text-body-sm text-error">
                    {errors.withinDeliveryRadius}
                  </p>
                )}
              </div>
            )}

            {/* Payment Option: Pay Online (UPI / QR) vs Pay at Stall / On Delivery */}
            <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
              <span className="font-label text-label-md text-on-surface">
                Payment Option *
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <button
                  type="button"
                  onClick={() => setPaymentMode('online')}
                  aria-pressed={paymentMode === 'online'}
                  className={`text-left rounded-lg p-4 flex items-start gap-3 transition-colors duration-state-change ${
                    paymentMode === 'online'
                      ? 'bg-primary-container/40 border-2 border-primary'
                      : 'bg-surface-container-low border border-outline-variant hover:border-primary'
                  }`}
                >
                  <QrCode className="w-5 h-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="flex flex-col">
                    <span className="font-title text-title-md text-primary">
                      Pay Online (UPI / QR)
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {orderType === 'Delivery'
                        ? 'Pay online via UPI QR once our stall accepts your delivery order'
                        : 'Pay online via UPI QR once our stall accepts your pickup order'}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMode('counter')}
                  aria-pressed={paymentMode === 'counter'}
                  className={`text-left rounded-lg p-4 flex items-start gap-3 transition-colors duration-state-change ${
                    paymentMode === 'counter'
                      ? 'bg-primary-container/40 border-2 border-primary'
                      : 'bg-surface-container-low border border-outline-variant hover:border-primary'
                  }`}
                >
                  <Banknote className="w-5 h-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="flex flex-col">
                    <span className="font-title text-title-md text-primary">
                      {orderType === 'Delivery' ? 'Pay on Delivery' : 'Pay at Stall'}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {orderType === 'Delivery'
                        ? 'Pay via QR / cash when delivered'
                        : 'Pay via QR / cash at pickup'}
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* Delivery / Order Instructions with Quick Rider Chips */}
            <div className="flex flex-col gap-2">
              <label
                htmlFor="order-notes"
                className="font-label text-label-md text-on-surface"
              >
                {orderType === 'Delivery'
                  ? 'Delivery & Kitchen Instructions (Optional)'
                  : 'Additional Instructions (Optional)'}
              </label>
              {orderType === 'Delivery' && (
                <div className="flex flex-wrap gap-1.5">
                  {DELIVERY_INSTRUCTION_PRESETS.map((preset) => {
                    const active = notes.toLowerCase().includes(preset.toLowerCase());
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleToggleInstructionPreset(preset)}
                        aria-pressed={active}
                        className={`px-3 py-1 rounded-full font-label text-label-sm border transition-colors ${
                          active
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-container-low text-on-surface border-outline-variant hover:border-primary'
                        }`}
                      >
                        {active ? `✓ ${preset}` : `+ ${preset}`}
                      </button>
                    );
                  })}
                </div>
              )}
              <textarea
                id="order-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  orderType === 'Delivery'
                    ? "e.g. Drop at door, give to gate, don't ring bell, less honey"
                    : 'e.g. Less honey, extra spoons, packed separately'
                }
                className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-3 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {/* Right Column: Order Summary + ORDER VIA WHATSAPP */}
          <aside className="lg:col-span-5 bg-surface-container rounded-xl border border-outline-variant p-6 sm:p-8 shadow-sm flex flex-col gap-gutter-md lg:sticky lg:top-24">
            <h2 className="font-headline text-headline-sm text-primary pb-gutter-sm border-b border-outline-variant">
              Order Summary
            </h2>

            {/* Itemized List */}
            <div className="flex flex-col gap-gutter-sm divide-y divide-outline-variant">
              {items.map((item, idx) => {
                const isCustomStack = Boolean(
                  item.isCustomStack || item.productId?.startsWith('custom-')
                );
                return (
                  <div
                    key={item.cartItemId}
                    className={`${idx === 0 ? 'pb-2' : 'pt-2 pb-2'} flex items-start justify-between gap-2 ${
                      isCustomStack
                        ? 'bg-accent-container/25 border border-accent/50 rounded-lg p-3 !border-b'
                        : ''
                    }`}
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      {isCustomStack && (
                        <span className="inline-flex items-center self-start px-2 py-0.5 rounded-full bg-accent text-on-accent font-label text-label-sm">
                          CUSTOM STACK · Build Your Stack
                        </span>
                      )}
                      <span className="font-title text-title-md text-primary">
                        {item.quantity}× {item.name}
                      </span>
                      {isCustomStack && item.customBuild ? (
                        <div className="font-body text-body-sm text-on-surface flex flex-col gap-0.5">
                          <span>
                            <strong>Base:</strong> {item.customBuild.base}
                          </span>
                          <span>
                            <strong>Spread / Sweetener:</strong> {item.customBuild.spread}
                          </span>
                          <span>
                            <strong>Toppings:</strong>{' '}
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

            {/* Totals */}
            <div className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-body text-body-md text-on-surface-variant">
                  Subtotal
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
                <span className="font-body text-body-md text-on-surface-variant">
                  Delivery Charge
                </span>
                <span className="font-mono text-mono-md text-on-surface tabular-nums">
                  {formatPrice(deliveryFee)}
                </span>
              </div>
            </div>

            <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between gap-2">
              <span className="font-title text-title-lg text-primary">Total Amount</span>
              <span className="font-mono text-headline-sm text-primary tabular-nums">
                {formatPrice(grandTotal)}
              </span>
            </div>

            {/* Mode-Specific Stall Acceptance & Prep Policy Notice */}
            <div className="bg-primary-container/45 rounded-xl p-4 border border-primary/25 flex items-start gap-3">
              <ShieldCheck
                className="w-5 h-5 text-primary mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="font-body text-body-sm text-on-surface flex flex-col gap-1">
                {orderType === 'Pickup' && paymentMode === 'online' && (
                  <>
                    <strong className="text-primary">
                      Stall Pickup · Online Payment Policy
                    </strong>
                    <p className="text-on-surface-variant text-pretty">
                      Fresh preparation begins <strong>only after our stall accepts your pickup order</strong>. Once accepted, you&apos;ll see an instant alert &amp; blinking <strong>Pay Online Now</strong> button in <strong>Your Orders</strong> so you can pay before pickup.
                    </p>
                  </>
                )}
                {orderType === 'Pickup' && paymentMode !== 'online' && (
                  <>
                    <strong className="text-primary">
                      Stall Pickup · Pay at Stall Policy
                    </strong>
                    <p className="text-on-surface-variant text-pretty">
                      Fresh preparation begins <strong>only after our stall accepts your pickup order</strong>. No advance payment needed — watch <strong>Your Orders</strong> for live updates and pay via <strong>Cash or Stall UPI QR</strong> when collecting.
                    </p>
                  </>
                )}
                {orderType === 'Delivery' && paymentMode === 'online' && (
                  <>
                    <strong className="text-primary">
                      2 km Delivery · Online Payment Policy
                    </strong>
                    <p className="text-on-surface-variant text-pretty">
                      Fresh preparation and local 2 km delivery begin <strong>only after our stall accepts your order</strong>. Once accepted, you&apos;ll see an instant alert &amp; blinking <strong>Pay Online Now</strong> button in <strong>Your Orders</strong> before dispatch.
                    </p>
                  </>
                )}
                {orderType === 'Delivery' && paymentMode !== 'online' && (
                  <>
                    <strong className="text-primary">
                      2 km Delivery · Pay on Delivery Policy
                    </strong>
                    <p className="text-on-surface-variant text-pretty">
                      Fresh preparation and local 2 km delivery begin <strong>only after our stall accepts your order</strong>. Watch <strong>Your Orders</strong> for live prep &amp; dispatch updates, and pay via <strong>Cash or UPI QR</strong> when your order arrives.
                    </p>
                  </>
                )}
              </div>
            </div>

            {!isStallOpen && (
              <div
                role="alert"
                className="bg-accent-container/60 border border-accent text-on-accent-container rounded-lg p-4 font-body text-body-sm"
              >
                <strong>Stall Closed:</strong> {closedMessage} ({summaryHours})
              </div>
            )}

            {hasSoldOutItems && (
              <div
                role="alert"
                className="bg-error/10 border border-error text-error rounded-lg p-4 font-body text-body-sm"
              >
                Your cart includes an item marked completed/sold out. Please{' '}
                <Link to="/cart" className="underline font-bold">
                  edit your cart
                </Link>{' '}
                before sending your order.
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="bg-error/10 border border-error text-error rounded-lg p-4 font-body text-body-sm flex flex-col gap-2"
              >
                <span>{submitError}</span>
                <button
                  type="button"
                  onClick={handleFallbackWhatsApp}
                  className="inline-flex items-center gap-1.5 self-start bg-primary text-on-primary px-4 py-2 rounded-full font-label text-label-sm"
                >
                  <MessageCircle className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>Send Backup Order via WhatsApp</span>
                </button>
              </div>
            )}

            {/* Primary CTA: PLACE ORDER */}
            <button
              type="submit"
              disabled={orderingBlocked || submitting}
              className={`w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-full font-body transition-transform duration-state-change ease-state-change ${
                orderingBlocked || submitting
                  ? 'bg-surface-container-high text-on-surface-variant border border-outline-variant cursor-not-allowed'
                  : 'bg-accent text-on-accent hover:opacity-95 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent shadow-sm'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              <span className="text-label-lg uppercase tracking-wide">
                {!isStallOpen
                  ? 'Stall Currently Closed'
                  : hasSoldOutItems
                    ? 'Update Cart First'
                    : submitting
                      ? 'Placing Your Order...'
                      : `Place Order · ${formatPrice(grandTotal)}`}
              </span>
            </button>
          </aside>
        </form>
      </section>

      <MapAddressPicker
        isOpen={mapPickerOpen}
        initialCoords={selectedCoords}
        onClose={() => setMapPickerOpen(false)}
        onConfirmLocation={handleConfirmMapLocation}
        onSwitchToPickup={() => {
          setMapPickerOpen(false);
          setOrderType('Pickup');
          setWithinDeliveryRadius(false);
          setGpsCheck({ status: 'idle', distanceKm: null, message: '' });
          setAddressCheck({ status: 'idle', distanceKm: null, message: '', lockedPin: null });
          setErrors((prev) => ({
            ...prev,
            deliveryAddress: undefined,
            withinDeliveryRadius: undefined,
          }));
        }}
      />
    </div>
  );
}
