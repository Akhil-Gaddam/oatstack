import { STORE_CONFIG } from '../data/products.js';

const EARTH_RADIUS_KM = 6371;
const SIX_DIGIT_PIN_REGEX = /\b(\d{6})\b/;

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculates straight-line (Haversine) distance in kilometers between two coordinates.
 */
export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Checks if a coordinate falls within STORE_CONFIG.deliveryRadiusKm of the stall.
 */
export function checkStallDeliveryRadius(
  userLat,
  userLng,
  stallCoords = STORE_CONFIG.stallLocation
) {
  const lat = Number(stallCoords?.lat) || STORE_CONFIG.stallLocation.lat;
  const lng = Number(stallCoords?.lng) || STORE_CONFIG.stallLocation.lng;
  const maxKm = Number(STORE_CONFIG.deliveryRadiusKm) || 2;
  const distanceKm = calculateDistanceKm(lat, lng, userLat, userLng);
  return {
    distanceKm: Number(distanceKm.toFixed(2)),
    maxKm,
    withinRadius: distanceKm <= maxKm,
  };
}

export function extractSixDigitPinCode(text) {
  const match = String(text || '').match(SIX_DIGIT_PIN_REGEX);
  return match ? match[1] : null;
}

/**
 * Known Hyderabad landmarks, neighborhoods & PIN codes around Biodiversity Park
 * used for instant autocomplete suggestions and PIN-verified distance checks.
 */
const HYDERABAD_PLACES = [
  {
    label: 'Biodiversity Park Junction, TSIIC Layout, Gachibowli, Hyderabad 500032',
    keywords: ['biodiversity', 'biodiversity park', 'biodiversity junction', 'tsiic', '500032'],
    lat: 17.4286,
    lng: 78.3752,
    postcode: '500032',
    isBroadArea: false,
  },
  {
    label: 'Telecom Nagar, Gachibowli, Hyderabad 500032',
    keywords: ['telecom nagar', '500032'],
    lat: 17.4342,
    lng: 78.3688,
    postcode: '500032',
    isBroadArea: false,
  },
  {
    label: 'Indira Nagar, Gachibowli, Hyderabad 500032',
    keywords: ['indira nagar', 'indiranagar', '500032'],
    lat: 17.4352,
    lng: 78.3658,
    postcode: '500032',
    isBroadArea: false,
  },
  {
    label: 'Raidurg Crossroad / Mindspace South, Gachibowli, Hyderabad 500032',
    keywords: ['raidurg', 'mindspace south', '500032'],
    lat: 17.4242,
    lng: 78.3822,
    postcode: '500032',
    isBroadArea: true,
  },
  {
    label: 'Gachibowli Circle, Hyderabad 500032',
    keywords: ['gachibowli', '500032'],
    lat: 17.4403,
    lng: 78.3534,
    postcode: '500032',
    isBroadArea: true,
  },
  {
    label: 'HITEC City / Mindspace Main, Hyderabad 500081',
    keywords: ['hitec city', 'hitech city', 'mindspace', '500081'],
    lat: 17.4435,
    lng: 78.3772,
    postcode: '500081',
    isBroadArea: true,
  },
  {
    label: 'Khajaguda, Gachibowli, Hyderabad 500032',
    keywords: ['khajaguda', '500032'],
    lat: 17.4148,
    lng: 78.3612,
    postcode: '500032',
    isBroadArea: true,
  },
  {
    label: 'Nanakramguda / Financial District, Hyderabad 500032',
    keywords: ['nanakramguda', 'financial district'],
    lat: 17.4165,
    lng: 78.3420,
    postcode: '500032',
    isBroadArea: false,
  },
  {
    label: 'Manikonda, Hyderabad 500089',
    keywords: ['manikonda', '500089'],
    lat: 17.4050,
    lng: 78.3875,
    postcode: '500089',
    isBroadArea: false,
  },
  {
    label: 'Madhapur, Hyderabad 500081',
    keywords: ['madhapur', '500081'],
    lat: 17.4483,
    lng: 78.3915,
    postcode: '500081',
    isBroadArea: false,
  },
  {
    label: 'Kondapur, Hyderabad 500084',
    keywords: ['kondapur', '500084'],
    lat: 17.4622,
    lng: 78.3568,
    postcode: '500084',
    isBroadArea: false,
  },
  {
    label: 'Jubilee Hills, Hyderabad 500033',
    keywords: ['jubilee hills', '500033'],
    lat: 17.4326,
    lng: 78.4071,
    postcode: '500033',
    isBroadArea: false,
  },
  {
    label: 'Tolichowki, Hyderabad 500008',
    keywords: ['tolichowki', '500008'],
    lat: 17.3992,
    lng: 78.4140,
    postcode: '500008',
    isBroadArea: false,
  },
  {
    label: 'Kokapet, Hyderabad 500075',
    keywords: ['kokapet', '500075'],
    lat: 17.3941,
    lng: 78.3324,
    postcode: '500075',
    isBroadArea: false,
  },
  {
    label: 'Banjara Hills, Hyderabad 500034',
    keywords: ['banjara hills', '500034'],
    lat: 17.4177,
    lng: 78.4399,
    postcode: '500034',
    isBroadArea: false,
  },
  {
    label: 'Kukatpally / KPHB, Hyderabad 500072',
    keywords: ['kukatpally', 'kphb', '500072'],
    lat: 17.4906,
    lng: 78.4014,
    postcode: '500072',
    isBroadArea: false,
  },
  {
    label: 'Miyapur, Hyderabad 500049',
    keywords: ['miyapur', '500049'],
    lat: 17.4968,
    lng: 78.3614,
    postcode: '500049',
    isBroadArea: false,
  },
  {
    label: 'Ameerpet, Hyderabad 500016',
    keywords: ['ameerpet', '500016', '500038'],
    lat: 17.4375,
    lng: 78.4482,
    postcode: '500016',
    isBroadArea: false,
  },
  {
    label: 'Secunderabad, Hyderabad 500003',
    keywords: ['secunderabad', '500003'],
    lat: 17.4399,
    lng: 78.4983,
    postcode: '500003',
    isBroadArea: false,
  },
];

function classifyDistanceResult(
  distanceKm,
  maxKm,
  isBroadArea,
  matchedLabel,
  stallName = STORE_CONFIG.stallLocation.stallName
) {
  const outsideThreshold = isBroadArea ? maxKm + 1.2 : maxKm + 0.3;

  if (distanceKm <= maxKm) {
    return {
      status: 'inside',
      distanceKm,
      matchedLabel,
      message: `Address verified within our ${maxKm} km zone (~${distanceKm} km from ${stallName}).`,
    };
  }

  if (distanceKm > outsideThreshold) {
    return {
      status: 'outside',
      distanceKm,
      matchedLabel,
      message: `This location is ~${distanceKm} km away — outside our ${maxKm} km delivery radius from ${stallName}.`,
    };
  }

  return {
    status: 'borderline',
    distanceKm,
    matchedLabel,
    message: `That neighborhood spans ~${distanceKm} km around our stall. Select a closer landmark, use Choose on Map, or check GPS to confirm within ${maxKm} km.`,
  };
}

/**
 * Searches address suggestions around the live stall location and separates
 * strictly within-radius (<= 2 km) suggestions from out-of-radius matches.
 */
export async function searchAddressSuggestions(
  query,
  signal,
  stallCoords = STORE_CONFIG.stallLocation
) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 2) return { inRadius: [], outOfRadius: [] };

  const stallLat = Number(stallCoords?.lat) || STORE_CONFIG.stallLocation.lat;
  const stallLng = Number(stallCoords?.lng) || STORE_CONFIG.stallLocation.lng;

  const lower = trimmed.toLowerCase();
  const localMatches = HYDERABAD_PLACES.filter(
    (place) =>
      place.label.toLowerCase().includes(lower) ||
      place.keywords.some((kw) => kw.includes(lower) || lower.includes(kw))
  ).map((place) => {
    const stats = checkStallDeliveryRadius(place.lat, place.lng, stallCoords);
    return {
      id: `local-${place.label}`,
      label: place.label,
      lat: place.lat,
      lng: place.lng,
      postcode: place.postcode,
      distanceKm: stats.distanceKm,
      withinRadius: stats.withinRadius,
      isBroadArea: place.isBroadArea,
      source: 'local',
    };
  });

  // Also query live OpenStreetMap Nominatim biased toward a ~6 km viewbox around the stall
  let remoteMatches = [];
  if (trimmed.length >= 3) {
    try {
      const hasCity = /hyderabad|telangana|india|500\d{3}/i.test(trimmed);
      const q = hasCity ? trimmed : `${trimmed}, Hyderabad, Telangana`;
      const dLng = 0.08;
      const dLat = 0.08;
      const viewbox = `${(stallLng - dLng).toFixed(4)},${(stallLat + dLat).toFixed(4)},${(
        stallLng + dLng
      ).toFixed(4)},${(stallLat - dLat).toFixed(4)}`;
      const url =
        `https://nominatim.openstreetmap.org/search?format=json&limit=8&countrycodes=in&addressdetails=1&viewbox=${viewbox}&q=` +
        encodeURIComponent(q);
      const res = await fetch(url, {
        signal,
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          remoteMatches = data.map((hit) => {
            const lat = Number(hit.lat);
            const lng = Number(hit.lon);
            const stats = checkStallDeliveryRadius(lat, lng, stallCoords);
            return {
              id: `osm-${hit.place_id}`,
              label: hit.display_name,
              lat,
              lng,
              postcode: hit.address?.postcode || extractSixDigitPinCode(hit.display_name) || '',
              distanceKm: stats.distanceKm,
              withinRadius: stats.withinRadius,
              isBroadArea: false,
              source: 'osm',
            };
          });
        }
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
    }
  }

  // Merge, deduplicate close coordinates/labels, and sort closest first
  const combined = [...localMatches, ...remoteMatches];
  const unique = [];
  for (const item of combined) {
    const duplicate = unique.some(
      (existing) =>
        existing.label.toLowerCase() === item.label.toLowerCase() ||
        (Math.abs(existing.lat - item.lat) < 0.0008 &&
          Math.abs(existing.lng - item.lng) < 0.0008)
    );
    if (!duplicate) {
      unique.push(item);
    }
  }
  unique.sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    inRadius: unique.filter((item) => item.withinRadius).slice(0, 6),
    outOfRadius: unique.filter((item) => !item.withinRadius).slice(0, 3),
  };
}

/**
 * Reverse-geocodes map pin or GPS coordinates into a human-readable address + PIN code.
 */
export async function reverseGeocodeCoords(
  lat,
  lng,
  signal,
  stallCoords = STORE_CONFIG.stallLocation
) {
  const stats = checkStallDeliveryRadius(lat, lng, stallCoords);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&addressdetails=1`;
    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const parts = [
        addr.road || addr.neighbourhood || addr.suburb || addr.quarter,
        addr.city_district || addr.suburb || addr.town || addr.city || 'Hyderabad',
        addr.state || 'Telangana',
        addr.postcode || '',
      ].filter(Boolean);
      const cleanLabel =
        Array.from(new Set(parts)).join(', ') ||
        data?.display_name ||
        `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

      return {
        ...stats,
        addressText: cleanLabel,
        postcode: addr.postcode || '',
      };
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
  }

  return {
    ...stats,
    addressText: `Pinned Location (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
    postcode: '',
  };
}

function matchByPinAndText(rawAddress, pinCode) {
  const lower = String(rawAddress || '').toLowerCase();
  // Prefer specific street/locality matches before broad neighborhood centroids
  const ordered = [
    ...HYDERABAD_PLACES.filter((p) => !p.isBroadArea),
    ...HYDERABAD_PLACES.filter((p) => p.isBroadArea),
  ];
  for (const place of ordered) {
    const matchesKeyword = place.keywords.some(
      (kw) => !/^\d{6}$/.test(kw) && lower.includes(kw)
    );
    if (matchesKeyword && (!place.postcode || place.postcode === pinCode)) {
      return place;
    }
  }
  // Then fall back strictly by the entered 6-digit PIN code
  return ordered.find((place) => place.postcode === pinCode) || null;
}

/**
 * Verifies a manually typed delivery address ONLY after a complete address + 6-digit PIN code
 * has been provided (so duplicate street names in other cities/PINs aren't judged prematurely).
 */
export async function verifyTypedAddressDistance(
  rawAddress,
  signal,
  stallCoords = STORE_CONFIG.stallLocation
) {
  const trimmed = String(rawAddress || '').trim();
  const pinCode = extractSixDigitPinCode(trimmed);
  const stallName = stallCoords?.stallName || STORE_CONFIG.stallLocation.stallName;

  if (trimmed.length < 10 || !pinCode) {
    return {
      status: 'needs_pincode',
      distanceKm: null,
      message:
        'Enter your full street address with a 6-digit PIN code (or pick a suggestion / Choose on Map) to confirm 2 km delivery.',
    };
  }

  // Try exact Nominatim lookup including the full street + PIN code first
  try {
    const hasCity = /hyderabad|telangana|india/i.test(trimmed);
    const q = hasCity ? trimmed : `${trimmed}, Hyderabad, Telangana`;
    const url =
      'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&addressdetails=1&q=' +
      encodeURIComponent(q);
    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const hit = data[0];
        const { distanceKm, maxKm } = checkStallDeliveryRadius(
          Number(hit.lat),
          Number(hit.lon),
          stallCoords
        );
        return classifyDistanceResult(distanceKm, maxKm, false, hit.display_name, stallName);
      }
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
  }

  // Fall back to matching locality paired with that verified PIN code
  const pinMatchedPlace = matchByPinAndText(trimmed, pinCode);
  if (pinMatchedPlace) {
    const { distanceKm, maxKm } = checkStallDeliveryRadius(
      pinMatchedPlace.lat,
      pinMatchedPlace.lng,
      stallCoords
    );
    return classifyDistanceResult(
      distanceKm,
      maxKm,
      pinMatchedPlace.isBroadArea,
      pinMatchedPlace.label,
      stallName
    );
  }

  // Try exact 6-digit PIN query on Nominatim as final fallback
  try {
    const url =
      'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&postalcode=' +
      encodeURIComponent(pinCode);
    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const { distanceKm, maxKm } = checkStallDeliveryRadius(
          Number(data[0].lat),
          Number(data[0].lon),
          stallCoords
        );
        return classifyDistanceResult(
          distanceKm,
          maxKm,
          true,
          data[0].display_name,
          stallName
        );
      }
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
  }

  return {
    status: 'unverified',
    distanceKm: null,
    message:
      'Could not auto-detect exact distance for that PIN/street. Please use "Choose on Map" or "Check My Distance (GPS)" to verify.',
  };
}
