import {
  STORE_CONFIG,
  formatPrice,
  getGoogleMapsDirectionsUrl,
} from '../data/products.js';

function parseCustomSubtitleFallback(subtitle = '') {
  const baseMatch = subtitle.match(/Base:\s*([^·]+)/i);
  const spreadMatch = subtitle.match(/Spread\/Sweetener:\s*([^·]+)/i);
  const toppingsMatch = subtitle.match(/Toppings:\s*(.+)$/i);
  if (!baseMatch && !spreadMatch && !toppingsMatch) return null;
  const toppingsRaw = toppingsMatch ? toppingsMatch[1].trim() : '';
  const toppings =
    toppingsRaw && toppingsRaw.toLowerCase() !== 'none'
      ? toppingsRaw.split(',').map((t) => t.trim()).filter(Boolean)
      : [];
  return {
    base: baseMatch ? baseMatch[1].trim() : '',
    spread: spreadMatch ? spreadMatch[1].trim() : '',
    toppings,
  };
}

/**
 * Formats a structured WhatsApp order message from customer details, cart items, and pricing breakdown.
 */
export function formatWhatsAppOrderMessage({
  orderId,
  customerName,
  customerPhone,
  orderType,
  paymentMode = 'online',
  deliveryAddress,
  notes,
  items,
  subtotal,
  packagingFee,
  deliveryFee,
  total,
}) {
  const cleanName = customerName.trim();
  const cleanPhone = customerPhone.trim();
  const orderRef = orderId || `OS-${String(Date.now()).slice(-4)}`;
  const isDelivery = orderType === 'Delivery';
  const isCounterPay = paymentMode === 'counter';
  const paymentModeLabel = isCounterPay
    ? isDelivery
      ? 'Pay on Delivery (QR / Cash)'
      : 'Pay at Stall (QR / Cash)'
    : 'Pay Online (UPI / QR)';
  const hasCustomStack = items.some(
    (item) => item.isCustomStack || item.productId?.startsWith('custom-')
  );

  const lines = [
    `*NEW ${isDelivery ? 'DELIVERY' : 'PICKUP'} ORDER #${orderRef} — OAT STACK*`,
    '',
    `Name: ${cleanName}`,
    `Mobile: ${cleanPhone}`,
    `Order Type: ${
      isDelivery
        ? `Home / Office Delivery (Within ${STORE_CONFIG.deliveryRadiusKm} km radius)`
        : 'Stall Pickup'
    }`,
    `Payment Mode: ${paymentModeLabel}`,
  ];

  if (isDelivery && deliveryAddress?.trim()) {
    lines.push(`Delivery Address: ${deliveryAddress.trim()}`);
  }

  if (hasCustomStack) {
    lines.push('', '*INCLUDES CUSTOM STACK (Build Your Stack)*');
  }

  lines.push('', '*Items Ordered:*');
  items.forEach((item, index) => {
    if (index > 0) {
      lines.push('');
    }
    const isCustom = Boolean(
      item.isCustomStack || item.productId?.startsWith('custom-')
    );
    const linePrice = formatPrice(item.unitPrice * item.quantity);

    if (isCustom) {
      lines.push(
        `*${index + 1}. ${item.quantity}x ${item.name}* [CUSTOM STACK] — ${linePrice}`
      );
      const build =
        item.customBuild || parseCustomSubtitleFallback(item.subtitle || '');

      if (build) {
        if (build.base) {
          lines.push(`   A) Base: ${build.base}`);
        }
        if (build.spread) {
          lines.push(`   B) Spread / Sweetener: ${build.spread}`);
        }
        if (build.toppings?.length) {
          lines.push('   C) Toppings:');
          build.toppings.forEach((topping, tIdx) => {
            lines.push(`      ${tIdx + 1}. ${topping}`);
          });
        } else {
          lines.push('   C) Toppings: None');
        }
      } else if (item.subtitle) {
        lines.push(`   A) Custom Build: ${item.subtitle}`);
      }
    } else {
      const details = item.subtitle ? ` (${item.subtitle})` : '';
      lines.push(`*${index + 1}. ${item.quantity}x ${item.name}*${details} — ${linePrice}`);
    }
  });

  const packagingText =
    Number(packagingFee) === 0 ? 'FREE (₹0)' : formatPrice(packagingFee);

  lines.push(
    '',
    `Subtotal: ${formatPrice(subtotal)}`,
    `Eco-Packaging & Prep: ${packagingText}`
  );

  if (isDelivery) {
    lines.push(`Delivery Charge: ${formatPrice(deliveryFee)}`);
  }

  lines.push(`*Total Amount: ${formatPrice(total)}*`);

  if (notes?.trim()) {
    lines.push('', `Instructions: ${notes.trim()}`);
  }

  lines.push(
    '',
    isDelivery
      ? isCounterPay
        ? `Note: Delivery is available only within a ${STORE_CONFIG.deliveryRadiusKm} km radius from ${STORE_CONFIG.stallLocation.stallName}. Payment Mode: Pay on Delivery. Please confirm this delivery order.`
        : `Note: Delivery is available only within a ${STORE_CONFIG.deliveryRadiusKm} km radius from ${STORE_CONFIG.stallLocation.stallName}. Payment Mode: Pay Online (UPI / QR). Please confirm and share your UPI QR / payment link.`
      : isCounterPay
      ? 'Payment Mode: Pay at Stall. Please confirm my pickup order.'
      : 'Payment Mode: Pay Online (UPI / QR). Please confirm and share your UPI QR / payment link.'
  );

  // 1-tap Owner Accept & Auto-Filled Reply link (separately tailored for Delivery vs Pickup and Payment Mode)
  const customerDigits = cleanPhone.replace(/[^\d]/g, '');
  if (customerDigits.length === 10) {
    const itemSummary = items
      .map((item) => `${item.quantity}x ${item.name}`)
      .join(', ');
    const mapsPinUrl = getGoogleMapsDirectionsUrl();
    const { stallName, streetAddress } = STORE_CONFIG.stallLocation;

    const { paymentLinkUrl, qrImageUrl, upiId } = STORE_CONFIG.paymentConfig || {};
    const liveOrigin =
      typeof window !== 'undefined' &&
      window.location?.origin &&
      !/localhost|127\.0\.0\.1/i.test(window.location.origin)
        ? window.location.origin
        : '';

    const singleMessagePaymentDetails = [];
    if (!isCounterPay) {
      if (paymentLinkUrl) {
        singleMessagePaymentDetails.push(`Payment Link: ${paymentLinkUrl}`);
      } else if (liveOrigin && (qrImageUrl || upiId)) {
        singleMessagePaymentDetails.push(
          `Payment / UPI QR Link: ${liveOrigin}/pay?order=${encodeURIComponent(
            orderRef
          )}&amount=${encodeURIComponent(total)}`
        );
      }
      if (upiId) {
        singleMessagePaymentDetails.push(`UPI ID: ${upiId}`);
      }
    }

    const acceptReply = isDelivery
      ? [
          `Hi ${cleanName}, thank you for choosing OAT STACK!`,
          `Your delivery order #${orderRef} (${itemSummary}) is confirmed within our ${STORE_CONFIG.deliveryRadiusKm} km delivery radius from ${stallName}, and is being freshly prepared right now.`,
          '',
          deliveryAddress?.trim() ? `Delivery Address: ${deliveryAddress.trim()}` : null,
          `Total Amount: ${formatPrice(total)}`,
          `Payment Mode: ${paymentModeLabel}`,
          `(Delivery applies strictly within ${STORE_CONFIG.deliveryRadiusKm} km of our stall location.)`,
          '',
          isCounterPay
            ? `It will be delivered directly to your address shortly once freshly prepared — please pay ${formatPrice(total)} via UPI QR or cash upon delivery.`
            : `To pay online, please use the attached UPI QR code / payment link in this message to pay ${formatPrice(total)} via GPay / PhonePe / Paytm and share the payment screenshot here — it will be delivered directly to your address once freshly prepared!`,
          ...singleMessagePaymentDetails,
        ]
          .filter((line) => line !== null)
          .join('\n')
      : [
          `Hi ${cleanName}, thank you for choosing OAT STACK!`,
          `Your pickup order #${orderRef} (${itemSummary}) has been accepted and is being freshly prepared right now (ready in ~10 mins).`,
          '',
          `Pickup Location: ${stallName}`,
          `Address: ${streetAddress}`,
          `Google Maps Link: ${mapsPinUrl}`,
          '',
          `Total Amount: ${formatPrice(total)}`,
          `Payment Mode: ${paymentModeLabel}`,
          isCounterPay
            ? `You can pay ${formatPrice(total)} via UPI QR or cash directly at the stall when picking up.`
            : `To pay online, use the attached UPI QR code / payment link in this message (and send your screenshot here).`,
          ...singleMessagePaymentDetails,
        ].join('\n');

    const acceptUrl = `https://wa.me/91${customerDigits}?text=${encodeURIComponent(
      acceptReply
    )}`;

    lines.push(
      '',
      '---',
      `Tap to Accept Order #${orderRef} & Reply to ${cleanName}:`,
      acceptUrl
    );
  }

  return lines.join('\n');
}

/**
 * Generates a WhatsApp click-to-chat URL using the configured stall WhatsApp number.
 */
export function buildWhatsAppUrl(message, customNumber = STORE_CONFIG.whatsappNumber) {
  const digits = String(customNumber).replace(/[^\d]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Opens WhatsApp click-to-chat in a new tab/window cleanly.
 */
export function openWhatsAppChat(message, customNumber = STORE_CONFIG.whatsappNumber) {
  const url = buildWhatsAppUrl(message, customNumber);
  window.open(url, '_blank', 'noopener,noreferrer');
  return url;
}
