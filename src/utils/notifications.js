/**
 * Multi-sound Web Audio alert & browser notification helper for OAT STACK.
 * Each order event plays a distinct tone pattern so customers and stall owners
 * can immediately tell different status changes apart by ear.
 */

let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockNotificationAudio() {
  try {
    getAudioContext();
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

function playSequence(notes, waveform = 'sine') {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const baseTime = ctx.currentTime + 0.02;

    notes.forEach(({ freq, offset = 0, duration = 0.18, gainPeak = 0.16, type }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || waveform;
      osc.frequency.setValueAtTime(freq, baseTime + offset);

      gain.gain.setValueAtTime(0.0001, baseTime + offset);
      gain.gain.linearRampToValueAtTime(gainPeak, baseTime + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, baseTime + offset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(baseTime + offset);
      osc.stop(baseTime + offset + duration + 0.02);
    });
  } catch {
    // Ignore browser audio errors gracefully
  }
}

/**
 * Distinct sound profiles for customer & owner indications:
 * - Customer:
 *   - order_accepted: Warm 2-note chime
 *   - order_accepted_pay_online: Bright 3-note rising alert (Pay Online Prompt)
 *   - order_ready: Joyful 4-note pickup/delivery ready fanfare
 *   - order_completed: Gentle 2-note high completion chime
 *   - order_cancelled: Low descending 2-note alert
 * - Owner:
 *   - owner_new_pickup: Crisp high 3-ding counter bell (Stall Pickup)
 *   - owner_new_delivery: Distinct 2-pulse double chime (2 km Delivery)
 *   - owner_online_paid: Upbeat 4-note cash-register chime (Online UPI Paid)
 */
export function playIndicationSound(kind) {
  switch (kind) {
    case 'order_placed':
      playSequence([
        { freq: 587.33, offset: 0, duration: 0.14, gainPeak: 0.16 }, // D5
        { freq: 880, offset: 0.12, duration: 0.24, gainPeak: 0.18 }, // A5
      ]);
      break;

    case 'order_accepted':
      playSequence([
        { freq: 523.25, offset: 0, duration: 0.18, gainPeak: 0.15 }, // C5
        { freq: 659.25, offset: 0.14, duration: 0.25, gainPeak: 0.16 }, // E5
      ]);
      break;

    case 'order_accepted_pay_online':
      playSequence(
        [
          { freq: 659.25, offset: 0, duration: 0.12, gainPeak: 0.18 }, // E5
          { freq: 783.99, offset: 0.1, duration: 0.12, gainPeak: 0.18 }, // G5
          { freq: 987.77, offset: 0.2, duration: 0.16, gainPeak: 0.2 }, // B5
          { freq: 659.25, offset: 0.42, duration: 0.12, gainPeak: 0.18 }, // E5
          { freq: 783.99, offset: 0.52, duration: 0.12, gainPeak: 0.18 }, // G5
          { freq: 987.77, offset: 0.62, duration: 0.26, gainPeak: 0.22 }, // B5
        ],
        'triangle'
      );
      break;

    case 'order_ready':
      playSequence(
        [
          { freq: 523.25, offset: 0, duration: 0.15, gainPeak: 0.18 }, // C5
          { freq: 659.25, offset: 0.13, duration: 0.15, gainPeak: 0.18 }, // E5
          { freq: 783.99, offset: 0.26, duration: 0.15, gainPeak: 0.18 }, // G5
          { freq: 1046.5, offset: 0.39, duration: 0.38, gainPeak: 0.22 }, // C6
        ],
        'triangle'
      );
      break;

    case 'order_completed':
      playSequence([
        { freq: 783.99, offset: 0, duration: 0.14, gainPeak: 0.14 }, // G5
        { freq: 1046.5, offset: 0.13, duration: 0.28, gainPeak: 0.16 }, // C6
      ]);
      break;

    case 'order_cancelled':
      playSequence(
        [
          { freq: 349.23, offset: 0, duration: 0.2, gainPeak: 0.14 }, // F4
          { freq: 261.63, offset: 0.18, duration: 0.32, gainPeak: 0.14 }, // C4
        ],
        'triangle'
      );
      break;

    case 'owner_new_pickup':
      playSequence([
        { freq: 880, offset: 0, duration: 0.14, gainPeak: 0.18 }, // A5
        { freq: 1108.73, offset: 0.11, duration: 0.14, gainPeak: 0.18 }, // C#6
        { freq: 1318.51, offset: 0.22, duration: 0.3, gainPeak: 0.2 }, // E6
      ]);
      break;

    case 'owner_new_delivery':
      playSequence(
        [
          { freq: 739.99, offset: 0, duration: 0.14, gainPeak: 0.2 }, // F#5
          { freq: 987.77, offset: 0.12, duration: 0.16, gainPeak: 0.2 }, // B5
          { freq: 739.99, offset: 0.34, duration: 0.14, gainPeak: 0.2 }, // F#5
          { freq: 987.77, offset: 0.46, duration: 0.28, gainPeak: 0.22 }, // B5
        ],
        'triangle'
      );
      break;

    case 'owner_online_paid':
      playSequence([
        { freq: 783.99, offset: 0, duration: 0.11, gainPeak: 0.17 }, // G5
        { freq: 987.77, offset: 0.09, duration: 0.11, gainPeak: 0.17 }, // B5
        { freq: 1174.66, offset: 0.18, duration: 0.11, gainPeak: 0.18 }, // D6
        { freq: 1567.98, offset: 0.27, duration: 0.34, gainPeak: 0.2 }, // G6
      ]);
      break;

    default:
      playSequence([{ freq: 880, offset: 0, duration: 0.2, gainPeak: 0.14 }]);
      break;
  }
}

export function getBrowserNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export async function requestBrowserNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await window.Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function showBrowserNotification(title, body, onClick) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (window.Notification.permission !== 'granted') return;
  try {
    const notif = new window.Notification(title, {
      body,
      tag: title,
    });
    if (typeof onClick === 'function') {
      notif.onclick = () => {
        window.focus();
        onClick();
        notif.close();
      };
    }
  } catch {
    // Ignore browser notification errors safely
  }
}
