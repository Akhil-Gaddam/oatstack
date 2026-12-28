import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { doc, increment, onSnapshot, setDoc } from 'firebase/firestore';
import {
  BOWL_BUILDER_OPTIONS,
  CATEGORIES,
  PRODUCTS,
  STORE_CONFIG,
  formatTime12h,
} from '../data/products';
import { db } from '../lib/firebase';

const STORE_SETTINGS_KEY = 'oat_stack_store_settings_v1';
const ADMIN_AUTH_KEY = 'oat_stack_admin_unlocked';
const ANALYTICS_CACHE_KEY = 'oat_stack_analytics_v1';
const BACKUPS_CACHE_KEY = 'oat_stack_deleted_backups_v1';
const VISITOR_ID_KEY = 'oat_stack_visitor_id_v1';
const MAX_BACKUPS = 25;

function loadCachedBackups() {
  try {
    const raw = window.localStorage.getItem(BACKUPS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_BACKUPS) : [];
  } catch {
    return [];
  }
}

function makeBackupEntry({ type, label, data }) {
  return {
    id: `bak-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: String(type || 'data'),
    label: String(label || 'Deleted data'),
    deletedAtMs: Date.now(),
    data,
  };
}

export function getOrCreateVisitorId() {
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (existing && existing.startsWith('v-')) return existing;
    const id = `v-${Math.random().toString(16).slice(2, 8).toUpperCase()}`;
    window.localStorage.setItem(VISITOR_ID_KEY, id);
    return id;
  } catch {
    return 'v-GUEST';
  }
}

function getGuestLabel(visitorId) {
  return `Guest #${String(visitorId || 'GUEST').replace(/^v-/, '').slice(0, 6).toUpperCase()}`;
}

const DEFAULT_ANALYTICS = {
  uniqueVisitors: 0,
  totalVisits: 0,
  totalPageViews: 0,
  pageViews: {},
  productViews: {},
  visitors: {},
  lastVisitedAtMs: null,
};

function normalizeAnalytics(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_ANALYTICS;
  return {
    uniqueVisitors: Math.max(0, Number(raw.uniqueVisitors) || 0),
    totalVisits: Math.max(0, Number(raw.totalVisits) || 0),
    totalPageViews: Math.max(0, Number(raw.totalPageViews) || 0),
    pageViews:
      raw.pageViews && typeof raw.pageViews === 'object' ? { ...raw.pageViews } : {},
    productViews:
      raw.productViews && typeof raw.productViews === 'object'
        ? { ...raw.productViews }
        : {},
    visitors:
      raw.visitors && typeof raw.visitors === 'object' ? { ...raw.visitors } : {},
    lastVisitedAtMs: Number(raw.lastVisitedAtMs) || null,
  };
}

function loadCachedAnalytics() {
  try {
    const raw = window.localStorage.getItem(ANALYTICS_CACHE_KEY);
    if (!raw) return DEFAULT_ANALYTICS;
    return normalizeAnalytics(JSON.parse(raw));
  } catch {
    return DEFAULT_ANALYTICS;
  }
}

function normalizeProductItem(item, fallbackIdx = 0) {
  if (!item || typeof item !== 'object') return null;
  const name = String(item.name || '').trim();
  const id = String(item.id || `item-${fallbackIdx}`).trim();
  if (!id || !name) return null;
  const price = Math.max(0, Number(item.price) || 0);
  const displayPrice = Math.max(price, Number(item.displayPrice) || price);
  const ingredients = Array.isArray(item.ingredients)
    ? item.ingredients.map((x) => String(x || '').trim()).filter(Boolean)
    : [];
  const nutrition = item.nutrition && typeof item.nutrition === 'object' ? item.nutrition : {};
  return {
    id,
    name,
    category: String(item.category || 'Oat Bowls').trim() || 'Oat Bowls',
    badgeLabel:
      String(item.badgeLabel || `${item.category || 'Oat Bowls'} · Fresh Daily`).trim(),
    displayPrice,
    price,
    veg: item.veg !== false,
    inStock: item.inStock !== false,
    isBestSeller: Boolean(item.isBestSeller),
    description: String(item.description || '').trim(),
    ingredients,
    image: String(item.image || '/images/sunrise_overnight_oats.jpg').trim(),
    prepNote:
      String(
        item.prepNote ||
          'Prepared fresh daily with whole-food ingredients in eco-friendly takeaway packaging.'
      ).trim(),
    nutrition: {
      isPlaceholder: Boolean(nutrition.isPlaceholder),
      statusLabel: String(nutrition.statusLabel || '1 Serving').trim(),
      note: String(
        nutrition.note ||
          'Approximate nutrition for 1 full serving prepared fresh with our standard recipe.'
      ).trim(),
      protein: String(nutrition.protein || '—').trim(),
      calories: String(nutrition.calories || '—').trim(),
      carbs: String(nutrition.carbs || '—').trim(),
      fibre: String(nutrition.fibre || '—').trim(),
    },
  };
}

function normalizeProductsList(rawList) {
  if (!Array.isArray(rawList) || rawList.length === 0) return null;
  const normalized = rawList.map(normalizeProductItem).filter(Boolean);
  return normalized.length > 0 ? normalized : null;
}

function normalizeBuilderOptionRow(opt, idx, includeSubtitle = true) {
  if (!opt || typeof opt !== 'object') return null;
  const name = String(opt.name || '').trim();
  const id = String(opt.id || `opt-${idx}`).trim();
  if (!id || !name) return null;
  const row = {
    id,
    name,
    priceDelta: Number(opt.priceDelta) || 0,
  };
  if (includeSubtitle) {
    row.subtitle = String(opt.subtitle || '').trim();
  }
  return row;
}

function normalizeBuilderOptions(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const bases = Array.isArray(raw.bases)
    ? raw.bases.map((o, i) => normalizeBuilderOptionRow(o, i, true)).filter(Boolean)
    : [];
  const proteins = Array.isArray(raw.proteins)
    ? raw.proteins.map((o, i) => normalizeBuilderOptionRow(o, i, true)).filter(Boolean)
    : [];
  const toppings = Array.isArray(raw.toppings)
    ? raw.toppings.map((o, i) => normalizeBuilderOptionRow(o, i, false)).filter(Boolean)
    : [];
  if (bases.length === 0 && proteins.length === 0 && toppings.length === 0) {
    return null;
  }
  return {
    basePrice: Math.max(0, Number(raw.basePrice) || BOWL_BUILDER_OPTIONS.basePrice),
    bases: bases.length > 0 ? bases : BOWL_BUILDER_OPTIONS.bases,
    proteins: proteins.length > 0 ? proteins : BOWL_BUILDER_OPTIONS.proteins,
    toppings: toppings.length > 0 ? toppings : BOWL_BUILDER_OPTIONS.toppings,
  };
}

function parseMinutesFromHhmm(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return null;
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function isWithinTimeWindow(openTime, closeTime, nowDate = new Date()) {
  const openMin = parseMinutesFromHhmm(openTime);
  const closeMin = parseMinutesFromHhmm(closeTime);
  if (openMin === null || closeMin === null || openMin === closeMin) return true;
  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
  if (openMin < closeMin) {
    return nowMin >= openMin && nowMin < closeMin;
  }
  return nowMin >= openMin || nowMin < closeMin;
}

const DEFAULT_STALL_LOCATION = {
  stallName: STORE_CONFIG.stallLocation.stallName,
  streetAddress: STORE_CONFIG.stallLocation.streetAddress,
  landmark: STORE_CONFIG.stallLocation.landmark,
  deliveryCoverageAreas: STORE_CONFIG.stallLocation.deliveryCoverageAreas,
  lat: Number(STORE_CONFIG.stallLocation.lat) || 17.4286,
  lng: Number(STORE_CONFIG.stallLocation.lng) || 78.3752,
  mapsQuery: STORE_CONFIG.stallLocation.mapsQuery || STORE_CONFIG.stallLocation.streetAddress,
  coordinatesLabel: STORE_CONFIG.stallLocation.coordinatesLabel || '17.4286° N, 78.3752° E',
};

function normalizeStallLocation(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_STALL_LOCATION;
  const lat = Number.isFinite(Number(raw.lat)) ? Number(raw.lat) : DEFAULT_STALL_LOCATION.lat;
  const lng = Number.isFinite(Number(raw.lng)) ? Number(raw.lng) : DEFAULT_STALL_LOCATION.lng;
  const stallName = String(raw.stallName || DEFAULT_STALL_LOCATION.stallName).trim();
  const streetAddress = String(raw.streetAddress || DEFAULT_STALL_LOCATION.streetAddress).trim();
  const mapsQuery = String(raw.mapsQuery || `${lat.toFixed(6)},${lng.toFixed(6)}`).trim();
  return {
    stallName,
    streetAddress,
    landmark: String(raw.landmark || DEFAULT_STALL_LOCATION.landmark).trim(),
    deliveryCoverageAreas: String(
      raw.deliveryCoverageAreas || DEFAULT_STALL_LOCATION.deliveryCoverageAreas
    ).trim(),
    lat,
    lng,
    mapsQuery,
    coordinatesLabel: `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`,
  };
}

const DEFAULT_BRAND_PROFILE = {
  brandName: STORE_CONFIG.brandName || 'OAT STACK',
  tagline: STORE_CONFIG.tagline || 'STACK YOUR ENERGY',
  logoUrl: '',
  whatsappNumber: STORE_CONFIG.whatsappNumber || '917981631052',
  phoneDisplay: STORE_CONFIG.phoneDisplay || '+91 79816 31052',
  email: STORE_CONFIG.email || 'hello@oatstack.co',
  ownerEmail: STORE_CONFIG.ownerAuth?.ownerEmail || '',
  instagramHandle: STORE_CONFIG.instagramHandle || '@oatstack.co',
  instagramUrl: STORE_CONFIG.instagramUrl || 'https://instagram.com',
  heroImage: '/images/hero_protein_oats.jpg',
  buildBowlImage: '/images/build_bowl_visual.jpg',
  stallImage: '/images/stall_location.jpg',
  aboutHeroImage: '/images/about_lifestyle_hero.jpg',
};

function normalizeBrandProfile(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_BRAND_PROFILE;
  const rawWa = String(raw.whatsappNumber || DEFAULT_BRAND_PROFILE.whatsappNumber).replace(
    /[^\d]/g,
    ''
  );
  return {
    brandName: String(raw.brandName || DEFAULT_BRAND_PROFILE.brandName).trim(),
    tagline: String(raw.tagline || DEFAULT_BRAND_PROFILE.tagline).trim(),
    logoUrl: String(raw.logoUrl || '').trim(),
    whatsappNumber: rawWa || DEFAULT_BRAND_PROFILE.whatsappNumber,
    phoneDisplay: String(raw.phoneDisplay || DEFAULT_BRAND_PROFILE.phoneDisplay).trim(),
    email: String(raw.email || DEFAULT_BRAND_PROFILE.email).trim(),
    ownerEmail: String(raw.ownerEmail ?? DEFAULT_BRAND_PROFILE.ownerEmail).trim(),
    instagramHandle: String(
      raw.instagramHandle || DEFAULT_BRAND_PROFILE.instagramHandle
    ).trim(),
    instagramUrl: String(raw.instagramUrl || DEFAULT_BRAND_PROFILE.instagramUrl).trim(),
    heroImage: String(raw.heroImage || DEFAULT_BRAND_PROFILE.heroImage).trim(),
    buildBowlImage: String(
      raw.buildBowlImage || DEFAULT_BRAND_PROFILE.buildBowlImage
    ).trim(),
    stallImage: String(raw.stallImage || DEFAULT_BRAND_PROFILE.stallImage).trim(),
    aboutHeroImage: String(
      raw.aboutHeroImage || DEFAULT_BRAND_PROFILE.aboutHeroImage
    ).trim(),
  };
}

const DEFAULT_SETTINGS = {
  isStallOpen: STORE_CONFIG.stallLocation.isStallOpen ?? true,
  onlineOrderingEnabled: STORE_CONFIG.stallLocation.onlineOrderingEnabled ?? true,
  autoScheduleEnabled: true,
  openTime: STORE_CONFIG.stallLocation.openTime || '06:00',
  closeTime: STORE_CONFIG.stallLocation.closeTime || '11:00',
  closedMessage:
    STORE_CONFIG.stallLocation.closedMessage ||
    'All stacked out for today! Back tomorrow at 6:00 AM.',
  soldOutIds: PRODUCTS.filter((p) => p.inStock === false).map((p) => p.id),
  hiddenProductIds: PRODUCTS.filter((p) => p.hiddenByDefault === true).map((p) => p.id),
  qrImageUrl: STORE_CONFIG.paymentConfig?.qrImageUrl || '',
  upiId: STORE_CONFIG.paymentConfig?.upiId || '',
  customProducts: null,
  customBuilderOptions: null,
  customStallLocation: null,
  customBrandProfile: null,
  hiddenReviewIds: [],
};

function normalizeSettings(parsed) {
  if (!parsed || typeof parsed !== 'object') return DEFAULT_SETTINGS;
  const customProducts = normalizeProductsList(parsed.customProducts);
  const effectiveProducts = customProducts || PRODUCTS;
  const validProductIds = new Set(effectiveProducts.map((p) => p.id));
  const customBuilderOptions = normalizeBuilderOptions(parsed.customBuilderOptions);
  const customStallLocation = parsed.customStallLocation
    ? normalizeStallLocation(parsed.customStallLocation)
    : null;
  const customBrandProfile = parsed.customBrandProfile
    ? normalizeBrandProfile(parsed.customBrandProfile)
    : null;
  return {
    isStallOpen:
      typeof parsed.isStallOpen === 'boolean'
        ? parsed.isStallOpen
        : DEFAULT_SETTINGS.isStallOpen,
    onlineOrderingEnabled:
      typeof parsed.onlineOrderingEnabled === 'boolean'
        ? parsed.onlineOrderingEnabled
        : DEFAULT_SETTINGS.onlineOrderingEnabled,
    autoScheduleEnabled:
      typeof parsed.autoScheduleEnabled === 'boolean'
        ? parsed.autoScheduleEnabled
        : DEFAULT_SETTINGS.autoScheduleEnabled,
    openTime:
      typeof parsed.openTime === 'string' && parsed.openTime.includes(':')
        ? parsed.openTime
        : DEFAULT_SETTINGS.openTime,
    closeTime:
      typeof parsed.closeTime === 'string' && parsed.closeTime.includes(':')
        ? parsed.closeTime
        : DEFAULT_SETTINGS.closeTime,
    closedMessage:
      typeof parsed.closedMessage === 'string'
        ? parsed.closedMessage
        : DEFAULT_SETTINGS.closedMessage,
    soldOutIds: Array.isArray(parsed.soldOutIds)
      ? parsed.soldOutIds.filter((id) => validProductIds.has(id))
      : DEFAULT_SETTINGS.soldOutIds,
    hiddenProductIds: Array.isArray(parsed.hiddenProductIds)
      ? parsed.hiddenProductIds.filter((id) => validProductIds.has(id))
      : DEFAULT_SETTINGS.hiddenProductIds,
    qrImageUrl:
      typeof parsed.qrImageUrl === 'string'
        ? parsed.qrImageUrl
        : DEFAULT_SETTINGS.qrImageUrl,
    upiId:
      typeof parsed.upiId === 'string'
        ? parsed.upiId
        : DEFAULT_SETTINGS.upiId,
    customProducts,
    customBuilderOptions,
    customStallLocation,
    customBrandProfile,
    hiddenReviewIds: Array.isArray(parsed.hiddenReviewIds)
      ? parsed.hiddenReviewIds.filter((id) => typeof id === 'string' && id.trim())
      : [],
  };
}

function loadStoreSettings() {
  try {
    const raw = window.localStorage.getItem(STORE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadAdminAuth() {
  try {
    return window.sessionStorage.getItem(ADMIN_AUTH_KEY) === 'true';
  } catch {
    return false;
  }
}

function syncSettingsToCloud(nextSettings) {
  setDoc(doc(db, 'settings', 'store'), nextSettings, { merge: true }).catch(() => {
    // Graceful fallback if Firestore rules/network block writes
  });
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(loadStoreSettings);
  const [analytics, setAnalytics] = useState(loadCachedAnalytics);
  const [deletedBackups, setDeletedBackups] = useState(loadCachedBackups);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(loadAdminAuth);
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowTick(Date.now());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage write errors gracefully
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ANALYTICS_CACHE_KEY, JSON.stringify(analytics));
    } catch {
      // Ignore storage write errors gracefully
    }
  }, [analytics]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BACKUPS_CACHE_KEY, JSON.stringify(deletedBackups));
    } catch {
      // Ignore storage write errors gracefully
    }
  }, [deletedBackups]);

  // Subscribe to real-time stall hours & sold-out status across all phones
  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'settings', 'store'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setSettings(normalizeSettings(data));
          if (data?.analytics) {
            setAnalytics(normalizeAnalytics(data.analytics));
          }
          if (Array.isArray(data?.deletedBackups)) {
            setDeletedBackups(data.deletedBackups.slice(0, MAX_BACKUPS));
          }
        }
      },
      () => {
        // Keep local settings gracefully if offline or not yet enabled
      }
    );
    return () => unsubscribe();
  }, []);

  const unlockAdmin = useCallback((pin) => {
    const expectedPin = String(STORE_CONFIG.adminPin || '1234');
    if (String(pin).trim() === expectedPin) {
      setIsAdminUnlocked(true);
      try {
        window.sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
      } catch {
        // Ignore session storage error
      }
      return true;
    }
    return false;
  }, []);

  const unlockAdminDirectly = useCallback(() => {
    setIsAdminUnlocked(true);
    try {
      window.sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
    } catch {
      // Ignore session storage error
    }
  }, []);

  const lockAdmin = useCallback(() => {
    setIsAdminUnlocked(false);
    try {
      window.sessionStorage.removeItem(ADMIN_AUTH_KEY);
    } catch {
      // Ignore session storage error
    }
  }, []);

  const updateTimings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      syncSettingsToCloud(next);
      return next;
    });
  }, []);

  const toggleProductStock = useCallback((productId) => {
    setSettings((prev) => {
      const exists = prev.soldOutIds.includes(productId);
      const next = {
        ...prev,
        soldOutIds: exists
          ? prev.soldOutIds.filter((id) => id !== productId)
          : [...prev.soldOutIds, productId],
      };
      syncSettingsToCloud(next);
      return next;
    });
  }, []);

  const toggleProductHidden = useCallback((productId) => {
    setSettings((prev) => {
      const currentHidden = Array.isArray(prev.hiddenProductIds)
        ? prev.hiddenProductIds
        : [];
      const exists = currentHidden.includes(productId);
      const next = {
        ...prev,
        hiddenProductIds: exists
          ? currentHidden.filter((id) => id !== productId)
          : [...currentHidden, productId],
      };
      syncSettingsToCloud(next);
      return next;
    });
  }, []);

  const setAllInStock = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, soldOutIds: [] };
      syncSettingsToCloud(next);
      return next;
    });
  }, []);

  const setAllSoldOut = useCallback(() => {
    setSettings((prev) => {
      const currentProducts = prev.customProducts || PRODUCTS;
      const next = { ...prev, soldOutIds: currentProducts.map((p) => p.id) };
      syncSettingsToCloud(next);
      return next;
    });
  }, []);

  const saveProduct = useCallback((productInput) => {
    setSettings((prev) => {
      const currentProducts = prev.customProducts || PRODUCTS;
      const cleanId =
        String(productInput.id || '').trim() ||
        `${String(productInput.name || 'item')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'item'}-${Date.now().toString(36).slice(-4)}`;
      const normalized = normalizeProductItem(
        { ...productInput, id: cleanId },
        currentProducts.length
      );
      if (!normalized) return prev;
      const existsIdx = currentProducts.findIndex((p) => p.id === cleanId);
      const nextProducts =
        existsIdx >= 0
          ? currentProducts.map((p, i) => (i === existsIdx ? normalized : p))
          : [...currentProducts, normalized];
      const next = { ...prev, customProducts: nextProducts };
      syncSettingsToCloud(next);
      return next;
    });
  }, []);

  const pushDeletedBackup = useCallback((entryInput) => {
    const entry = makeBackupEntry(entryInput);
    setDeletedBackups((prev) => {
      const next = [entry, ...prev].slice(0, MAX_BACKUPS);
      setDoc(doc(db, 'settings', 'store'), { deletedBackups: next }, { merge: true }).catch(
        () => {}
      );
      return next;
    });
    return entry;
  }, []);

  const clearDeletedBackups = useCallback(() => {
    setDeletedBackups([]);
    setDoc(doc(db, 'settings', 'store'), { deletedBackups: [] }, { merge: true }).catch(
      () => {}
    );
  }, []);

  const deleteProduct = useCallback(
    (productId) => {
      setSettings((prev) => {
        const currentProducts = prev.customProducts || PRODUCTS;
        const removed = currentProducts.find((p) => p.id === productId);
        if (removed) {
          pushDeletedBackup({
            type: 'menu_item',
            label: `Deleted menu item "${removed.name}"`,
            data: {
              product: removed,
              wasSoldOut: prev.soldOutIds.includes(productId),
            },
          });
        }
        const nextProducts = currentProducts.filter((p) => p.id !== productId);
        const next = {
          ...prev,
          customProducts: nextProducts.length > 0 ? nextProducts : [],
          soldOutIds: prev.soldOutIds.filter((id) => id !== productId),
        };
        syncSettingsToCloud(next);
        return next;
      });
    },
    [pushDeletedBackup]
  );

  const saveBuilderOptions = useCallback((nextBuilderInput) => {
    setSettings((prev) => {
      const normalized = normalizeBuilderOptions(nextBuilderInput);
      if (!normalized) return prev;
      const next = { ...prev, customBuilderOptions: normalized };
      syncSettingsToCloud(next);
      return next;
    });
  }, []);

  const resetMenuToDefaults = useCallback(() => {
    setSettings((prev) => {
      const currentProducts = prev.customProducts || PRODUCTS;
      pushDeletedBackup({
        type: 'menu_reset',
        label: `Reset Menu & Ingredients (${currentProducts.length} items)`,
        data: {
          customProducts: prev.customProducts || currentProducts,
          customBuilderOptions: prev.customBuilderOptions || BOWL_BUILDER_OPTIONS,
          soldOutIds: prev.soldOutIds || [],
        },
      });
      const next = {
        ...prev,
        customProducts: null,
        customBuilderOptions: null,
        soldOutIds: [],
      };
      syncSettingsToCloud(next);
      return next;
    });
  }, [pushDeletedBackup]);

  const updateStallLocation = useCallback((locationPatch) => {
    setSettings((prev) => {
      const current = prev.customStallLocation || DEFAULT_STALL_LOCATION;
      const merged = normalizeStallLocation({ ...current, ...locationPatch });
      const next = { ...prev, customStallLocation: merged };
      syncSettingsToCloud(next);
      return next;
    });
  }, []);

  const resetStallLocation = useCallback(() => {
    setSettings((prev) => {
      if (prev.customStallLocation) {
        pushDeletedBackup({
          type: 'stall_location_reset',
          label: `Reset Stall Location ("${prev.customStallLocation.name || 'Stall'}")`,
          data: { customStallLocation: prev.customStallLocation },
        });
      }
      const next = { ...prev, customStallLocation: null };
      syncSettingsToCloud(next);
      return next;
    });
  }, [pushDeletedBackup]);

  const hideReviewId = useCallback((reviewId) => {
    if (!reviewId) return;
    setSettings((prev) => {
      if (prev.hiddenReviewIds.includes(reviewId)) return prev;
      const next = {
        ...prev,
        hiddenReviewIds: [...prev.hiddenReviewIds, reviewId],
      };
      syncSettingsToCloud(next);
      return next;
    });
  }, []);

  const unhideReviewId = useCallback((reviewId) => {
    if (!reviewId) return;
    setSettings((prev) => {
      if (!prev.hiddenReviewIds.includes(reviewId)) return prev;
      const next = {
        ...prev,
        hiddenReviewIds: prev.hiddenReviewIds.filter((id) => id !== reviewId),
      };
      syncSettingsToCloud(next);
      return next;
    });
  }, []);

  const clearHiddenReviews = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, hiddenReviewIds: [] };
      syncSettingsToCloud(next);
      return next;
    });
  }, []);

  const updateBrandProfile = useCallback((patch) => {
    setSettings((prev) => {
      const current = prev.customBrandProfile || DEFAULT_BRAND_PROFILE;
      const next = {
        ...prev,
        customBrandProfile: normalizeBrandProfile({ ...current, ...patch }),
      };
      syncSettingsToCloud(next);
      return next;
    });
  }, []);

  const resetBrandProfile = useCallback(() => {
    setSettings((prev) => {
      if (prev.customBrandProfile) {
        pushDeletedBackup({
          type: 'brand_reset',
          label: `Reset Brand & Contact Settings`,
          data: { customBrandProfile: prev.customBrandProfile },
        });
      }
      const next = { ...prev, customBrandProfile: null };
      syncSettingsToCloud(next);
      return next;
    });
  }, [pushDeletedBackup]);

  const recordPageVisit = useCallback(
    ({
      pageKey,
      productId = null,
      isNewVisitor = false,
      isNewSession = false,
      visitorId = null,
      device = 'Mobile',
    }) => {
      const now = Date.now();
      const vid = visitorId || getOrCreateVisitorId();
      const label = getGuestLabel(vid);

      setAnalytics((prev) => {
        const existingVisitor = prev.visitors?.[vid] || {
          id: vid,
          label,
          name: '',
          phone: '',
          device,
          visitCount: 0,
          pageViewCount: 0,
          firstSeenAtMs: now,
          lastSeenAtMs: now,
          lastPage: pageKey || 'home',
        };
        const updatedVisitor = {
          ...existingVisitor,
          id: vid,
          label: existingVisitor.label || label,
          device: device || existingVisitor.device,
          visitCount: Math.max(1, (Number(existingVisitor.visitCount) || 0) + (isNewSession ? 1 : 0)),
          pageViewCount: (Number(existingVisitor.pageViewCount) || 0) + 1,
          firstSeenAtMs: Number(existingVisitor.firstSeenAtMs) || now,
          lastSeenAtMs: now,
          lastPage: pageKey || existingVisitor.lastPage,
        };

        return {
          uniqueVisitors: prev.uniqueVisitors + (isNewVisitor ? 1 : 0),
          totalVisits: prev.totalVisits + (isNewSession ? 1 : 0),
          totalPageViews: prev.totalPageViews + 1,
          pageViews: pageKey
            ? {
                ...prev.pageViews,
                [pageKey]: (Number(prev.pageViews?.[pageKey]) || 0) + 1,
              }
            : prev.pageViews,
          productViews: productId
            ? {
                ...prev.productViews,
                [productId]: (Number(prev.productViews?.[productId]) || 0) + 1,
              }
            : prev.productViews,
          visitors: {
            ...prev.visitors,
            [vid]: updatedVisitor,
          },
          lastVisitedAtMs: now,
        };
      });

      const visitorPatch = {
        id: vid,
        label,
        device,
        pageViewCount: increment(1),
        lastSeenAtMs: now,
        lastPage: pageKey || 'home',
      };
      if (isNewVisitor) visitorPatch.firstSeenAtMs = now;
      if (isNewSession) visitorPatch.visitCount = increment(1);

      const analyticsPatch = {
        totalPageViews: increment(1),
        lastVisitedAtMs: now,
        visitors: { [vid]: visitorPatch },
      };
      if (isNewVisitor) analyticsPatch.uniqueVisitors = increment(1);
      if (isNewSession) analyticsPatch.totalVisits = increment(1);
      if (pageKey) {
        analyticsPatch.pageViews = { [pageKey]: increment(1) };
      }
      if (productId) {
        analyticsPatch.productViews = { [productId]: increment(1) };
      }

      setDoc(doc(db, 'settings', 'store'), { analytics: analyticsPatch }, { merge: true }).catch(
        () => {
          // Graceful fallback if offline
        }
      );
    },
    []
  );

  const identifyVisitor = useCallback(({ name = '', phone = '' } = {}) => {
    const cleanName = String(name || '').trim();
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(0, 10);
    if (!cleanName && !cleanPhone) return;

    const vid = getOrCreateVisitorId();
    const label = getGuestLabel(vid);
    const now = Date.now();

    setAnalytics((prev) => {
      const existing = prev.visitors?.[vid] || {
        id: vid,
        label,
        visitCount: 1,
        pageViewCount: 1,
        firstSeenAtMs: now,
        lastSeenAtMs: now,
        lastPage: 'home',
      };
      return {
        ...prev,
        visitors: {
          ...prev.visitors,
          [vid]: {
            ...existing,
            id: vid,
            label,
            ...(cleanName ? { name: cleanName } : {}),
            ...(cleanPhone ? { phone: cleanPhone } : {}),
            lastSeenAtMs: now,
          },
        },
      };
    });

    const visitorPatch = {
      id: vid,
      label,
      lastSeenAtMs: now,
      ...(cleanName ? { name: cleanName } : {}),
      ...(cleanPhone ? { phone: cleanPhone } : {}),
    };
    setDoc(
      doc(db, 'settings', 'store'),
      { analytics: { visitors: { [vid]: visitorPatch } } },
      { merge: true }
    ).catch(() => {});
  }, []);

  const resetAnalytics = useCallback(() => {
    setAnalytics((prev) => {
      if ((prev?.totalVisits || 0) > 0 || (prev?.totalPageViews || 0) > 0) {
        pushDeletedBackup({
          type: 'analytics_reset',
          label: `Reset Website Views (${prev.uniqueVisitors || 0} visitors, ${prev.totalVisits || 0} visits)`,
          data: { analytics: prev },
        });
      }
      return DEFAULT_ANALYTICS;
    });
    setDoc(
      doc(db, 'settings', 'store'),
      { analytics: DEFAULT_ANALYTICS },
      { merge: true }
    ).catch(() => {});
  }, [pushDeletedBackup]);

  const restoreBackup = useCallback(
    (backupId) => {
      const target = deletedBackups.find((b) => b.id === backupId);
      if (!target) return { ok: false, message: 'Backup item not found.' };

      const removeFromBackups = () => {
        setDeletedBackups((prev) => {
          const next = prev.filter((b) => b.id !== backupId);
          setDoc(doc(db, 'settings', 'store'), { deletedBackups: next }, { merge: true }).catch(
            () => {}
          );
          return next;
        });
      };

      if (target.type === 'menu_item' && target.data?.product) {
        setSettings((prev) => {
          const currentProducts = prev.customProducts || PRODUCTS;
          const exists = currentProducts.some((p) => p.id === target.data.product.id);
          const nextProducts = exists
            ? currentProducts.map((p) =>
                p.id === target.data.product.id ? target.data.product : p
              )
            : [...currentProducts, target.data.product];
          const nextSoldOut = target.data.wasSoldOut
            ? Array.from(new Set([...prev.soldOutIds, target.data.product.id]))
            : prev.soldOutIds;
          const next = { ...prev, customProducts: nextProducts, soldOutIds: nextSoldOut };
          syncSettingsToCloud(next);
          return next;
        });
        removeFromBackups();
        return { ok: true, message: `Restored "${target.data.product.name}" to your live menu!` };
      }

      if (target.type === 'menu_reset' && target.data) {
        setSettings((prev) => {
          const next = {
            ...prev,
            customProducts: Array.isArray(target.data.customProducts)
              ? target.data.customProducts
              : prev.customProducts,
            customBuilderOptions: target.data.customBuilderOptions || prev.customBuilderOptions,
            soldOutIds: Array.isArray(target.data.soldOutIds)
              ? target.data.soldOutIds
              : prev.soldOutIds,
          };
          syncSettingsToCloud(next);
          return next;
        });
        removeFromBackups();
        return { ok: true, message: 'Restored your previous Menu & Custom Bowl Ingredients!' };
      }

      if (target.type === 'brand_reset' && target.data?.customBrandProfile) {
        setSettings((prev) => {
          const next = {
            ...prev,
            customBrandProfile: normalizeBrandProfile(target.data.customBrandProfile),
          };
          syncSettingsToCloud(next);
          return next;
        });
        removeFromBackups();
        return { ok: true, message: 'Restored your previous Brand & Contact settings!' };
      }

      if (target.type === 'stall_location_reset' && target.data?.customStallLocation) {
        setSettings((prev) => {
          const next = {
            ...prev,
            customStallLocation: normalizeStallLocation(target.data.customStallLocation),
          };
          syncSettingsToCloud(next);
          return next;
        });
        removeFromBackups();
        return { ok: true, message: 'Restored your previous Stall Location!' };
      }

      if (target.type === 'analytics_reset' && target.data?.analytics) {
        const restored = normalizeAnalytics(target.data.analytics);
        setAnalytics(restored);
        setDoc(doc(db, 'settings', 'store'), { analytics: restored }, { merge: true }).catch(
          () => {}
        );
        removeFromBackups();
        return { ok: true, message: 'Restored your previous Website Views & Visitor counts!' };
      }

      if (target.type === 'review' && target.data?.review) {
        const review = target.data.review;
        unhideReviewId(review.id);
        setDoc(doc(db, 'reviews', review.id), review).catch(() => {});
        removeFromBackups();
        return { ok: true, message: `Restored review by "${review.author || 'Customer'}"!` };
      }

      if (target.type === 'reviews_reset' && target.data) {
        if (Array.isArray(target.data.hiddenReviewIds)) {
          setSettings((prev) => {
            const next = { ...prev, hiddenReviewIds: target.data.hiddenReviewIds };
            syncSettingsToCloud(next);
            return next;
          });
        }
        removeFromBackups();
        return { ok: true, message: 'Restored your previous review visibility settings!' };
      }

      if (target.type === 'feedback' && target.data?.feedback) {
        const fb = target.data.feedback;
        setDoc(doc(db, 'feedback', fb.id), fb).catch(() => {});
        removeFromBackups();
        return { ok: true, message: `Restored feedback from "${fb.name || 'Customer'}"!` };
      }

      return { ok: false, message: 'Could not restore this item automatically.' };
    },
    [deletedBackups, unhideReviewId]
  );

  const resetStoreSettings = useCallback(() => {
    setSettings((prev) => {
      pushDeletedBackup({
        type: 'menu_reset',
        label: `Reset Store Settings & Timings`,
        data: {
          customProducts: prev.customProducts || PRODUCTS,
          customBuilderOptions: prev.customBuilderOptions || BOWL_BUILDER_OPTIONS,
          soldOutIds: prev.soldOutIds || [],
        },
      });
      return DEFAULT_SETTINGS;
    });
    syncSettingsToCloud(DEFAULT_SETTINGS);
  }, [pushDeletedBackup]);

  const allProducts = useMemo(
    () => (Array.isArray(settings.customProducts) ? settings.customProducts : PRODUCTS),
    [settings.customProducts]
  );

  const hiddenProductSet = useMemo(
    () => new Set(Array.isArray(settings.hiddenProductIds) ? settings.hiddenProductIds : []),
    [settings.hiddenProductIds]
  );

  const products = useMemo(
    () => allProducts.filter((p) => !hiddenProductSet.has(p.id)),
    [allProducts, hiddenProductSet]
  );

  const builderOptions = useMemo(
    () => settings.customBuilderOptions || BOWL_BUILDER_OPTIONS,
    [settings.customBuilderOptions]
  );

  const stallLocation = useMemo(
    () => settings.customStallLocation || DEFAULT_STALL_LOCATION,
    [settings.customStallLocation]
  );

  const brandProfile = useMemo(
    () => settings.customBrandProfile || DEFAULT_BRAND_PROFILE,
    [settings.customBrandProfile]
  );

  const isWithinHours = useMemo(
    () => isWithinTimeWindow(settings.openTime, settings.closeTime, new Date(nowTick)),
    [settings.openTime, settings.closeTime, nowTick]
  );

  const effectiveStallOpen = Boolean(
    settings.isStallOpen && (!settings.autoScheduleEnabled || isWithinHours)
  );
  const isOrderingActive = Boolean(settings.onlineOrderingEnabled && effectiveStallOpen);

  const closedReason = !settings.onlineOrderingEnabled
    ? 'showcase'
    : !settings.isStallOpen
      ? 'manual'
      : settings.autoScheduleEnabled && !isWithinHours
        ? 'outside_hours'
        : null;

  const categories = useMemo(() => {
    const dynamicCats = Array.from(
      new Set(products.map((p) => p.category).filter(Boolean))
    );
    return dynamicCats.length > 0 ? ['All', ...dynamicCats] : CATEGORIES;
  }, [products]);

  const isProductSoldOut = useCallback(
    (productId) => settings.soldOutIds.includes(productId),
    [settings.soldOutIds]
  );

  const isProductHidden = useCallback(
    (productId) => hiddenProductSet.has(productId),
    [hiddenProductSet]
  );

  const formattedHoursRange = useMemo(() => {
    const openLabel = formatTime12h(settings.openTime);
    const closeLabel = formatTime12h(settings.closeTime);
    return `${openLabel} – ${closeLabel}`;
  }, [settings.openTime, settings.closeTime]);

  const hoursBadge = useMemo(() => {
    if (effectiveStallOpen) {
      return `Open Daily · ${formattedHoursRange}`;
    }
    if (settings.isStallOpen && settings.autoScheduleEnabled && !isWithinHours) {
      return `Timings: ${formattedHoursRange} · Offline Now`;
    }
    return `Timings: ${formattedHoursRange} · Closed`;
  }, [
    effectiveStallOpen,
    settings.isStallOpen,
    settings.autoScheduleEnabled,
    isWithinHours,
    formattedHoursRange,
  ]);

  const summaryHours = useMemo(
    () => `Daily Timings: ${formattedHoursRange}`,
    [formattedHoursRange]
  );

  const value = useMemo(
    () => ({
      ...settings,
      isStallOpen: effectiveStallOpen,
      rawIsStallOpen: settings.isStallOpen,
      isWithinHours,
      isOrderingActive,
      closedReason,
      stallLocation,
      brandProfile,
      analytics,
      deletedBackups,
      allProducts,
      products,
      categories,
      builderOptions,
      formattedHoursRange,
      hoursBadge,
      summaryHours,
      isAdminUnlocked,
      unlockAdmin,
      unlockAdminDirectly,
      lockAdmin,
      updateTimings,
      toggleProductStock,
      toggleProductHidden,
      setAllInStock,
      setAllSoldOut,
      saveProduct,
      deleteProduct,
      saveBuilderOptions,
      resetMenuToDefaults,
      updateStallLocation,
      resetStallLocation,
      updateBrandProfile,
      resetBrandProfile,
      hideReviewId,
      unhideReviewId,
      clearHiddenReviews,
      recordPageVisit,
      identifyVisitor,
      resetAnalytics,
      pushDeletedBackup,
      restoreBackup,
      clearDeletedBackups,
      resetStoreSettings,
      isProductSoldOut,
      isProductHidden,
    }),
    [
      settings,
      effectiveStallOpen,
      isWithinHours,
      isOrderingActive,
      closedReason,
      stallLocation,
      brandProfile,
      analytics,
      deletedBackups,
      allProducts,
      products,
      categories,
      builderOptions,
      formattedHoursRange,
      hoursBadge,
      summaryHours,
      isAdminUnlocked,
      unlockAdmin,
      unlockAdminDirectly,
      lockAdmin,
      updateTimings,
      toggleProductStock,
      toggleProductHidden,
      setAllInStock,
      setAllSoldOut,
      saveProduct,
      deleteProduct,
      saveBuilderOptions,
      resetMenuToDefaults,
      updateStallLocation,
      resetStallLocation,
      updateBrandProfile,
      resetBrandProfile,
      hideReviewId,
      unhideReviewId,
      clearHiddenReviews,
      recordPageVisit,
      identifyVisitor,
      resetAnalytics,
      pushDeletedBackup,
      restoreBackup,
      clearDeletedBackups,
      resetStoreSettings,
      isProductSoldOut,
      isProductHidden,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
}
