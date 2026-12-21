import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Check, LocateFixed, MapPin, RotateCcw, Save } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { STORE_CONFIG } from '../data/products';
import { reverseGeocodeCoords } from '../utils/distance';

function createStallPinIcon(labelText) {
  return L.divIcon({
    className: 'oat-stack-admin-stall-pin',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);pointer-events:none;">
      <span style="background:#234C36;color:#fff;font-family:Lato,sans-serif;font-size:11px;font-weight:700;padding:3px 9px;border-radius:9999px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.3);border:2px solid #fff;">${labelText}</span>
      <span style="width:14px;height:14px;border-radius:9999px;background:#D98232;border:2px solid #fff;box-shadow:0 2px 4px rgba(0,0,0,0.35);margin-top:2px;"></span>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export default function AdminStallMapPicker() {
  const { stallLocation, updateStallLocation, resetStallLocation } = useStore();
  const radiusKm = Number(STORE_CONFIG.deliveryRadiusKm) || 2;

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);

  const [draft, setDraft] = useState(stallLocation);
  const [gpsStatus, setGpsStatus] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setDraft(stallLocation);
  }, [stallLocation]);

  const movePinTo = async (nextLat, nextLng) => {
    setDraft((prev) => ({
      ...prev,
      lat: nextLat,
      lng: nextLng,
      mapsQuery: `${nextLat.toFixed(6)},${nextLng.toFixed(6)}`,
    }));

    if (markerRef.current) {
      markerRef.current.setLatLng([nextLat, nextLng]);
    }
    if (circleRef.current) {
      circleRef.current.setLatLng([nextLat, nextLng]);
    }

    try {
      const geo = await reverseGeocodeCoords(nextLat, nextLng, undefined, {
        lat: nextLat,
        lng: nextLng,
      });
      if (geo?.addressText) {
        setDraft((prev) => ({
          ...prev,
          lat: nextLat,
          lng: nextLng,
          streetAddress: geo.addressText,
          mapsQuery: `${nextLat.toFixed(6)},${nextLng.toFixed(6)}`,
        }));
      }
    } catch {
      // Keep coordinates cleanly if offline
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current) return undefined;

    const startLat = Number(stallLocation.lat) || 17.4286;
    const startLng = Number(stallLocation.lng) || 78.3752;

    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLng],
      zoom: 15,
      scrollWheelZoom: true,
    });
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const circle = L.circle([startLat, startLng], {
      radius: radiusKm * 1000,
      color: '#234C36',
      weight: 2,
      dashArray: '6 4',
      fillColor: '#BFEDCF',
      fillOpacity: 0.22,
    }).addTo(map);
    circleRef.current = circle;

    const marker = L.marker([startLat, startLng], {
      icon: createStallPinIcon('Drag or Tap Stall Spot'),
      draggable: true,
    }).addTo(map);
    markerRef.current = marker;

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      movePinTo(pos.lat, pos.lng);
    });

    map.on('click', (e) => {
      movePinTo(e.latlng.lat, e.latlng.lng);
    });

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
  }, [radiusKm]);

  // Keep map view synced if Firestore stall coordinates update externally
  useEffect(() => {
    const lat = Number(stallLocation.lat);
    const lng = Number(stallLocation.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    if (markerRef.current) markerRef.current.setLatLng([lat, lng]);
    if (circleRef.current) circleRef.current.setLatLng([lat, lng]);
    if (mapInstanceRef.current) mapInstanceRef.current.setView([lat, lng], 15);
  }, [stallLocation.lat, stallLocation.lng]);

  const handleUseMyCurrentGps = () => {
    if (!navigator?.geolocation) {
      setGpsStatus('GPS is not supported on this device/browser. Tap the map instead.');
      return;
    }
    setGpsLoading(true);
    setGpsStatus('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const { latitude, longitude } = pos.coords;
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([latitude, longitude], 16, { animate: true });
        }
        movePinTo(latitude, longitude);
        setGpsStatus(
          `GPS captured (${latitude.toFixed(5)}, ${longitude.toFixed(5)}). Tap "Save Exact Stall Location" below!`
        );
      },
      () => {
        setGpsLoading(false);
        setGpsStatus('Unable to access GPS. Allow location permission or tap directly on the map.');
      },
      { enableHighAccuracy: true, timeout: 9000 }
    );
  };

  const handleSaveLocation = (event) => {
    event.preventDefault();
    updateStallLocation({
      ...draft,
      mapsQuery: `${Number(draft.lat).toFixed(6)},${Number(draft.lng).toFixed(6)}`,
    });
    setSavedNotice('Exact stall location & 2 km delivery zone updated live for every customer!');
    setTimeout(() => setSavedNotice(''), 3000);
  };

  const handleReset = () => {
    if (window.confirm('Reset stall location back to Biodiversity Park defaults?')) {
      resetStallLocation();
      setSavedNotice('Stall location restored to Biodiversity Park defaults.');
      setTimeout(() => setSavedNotice(''), 2500);
    }
  };

  return (
    <form
      onSubmit={handleSaveLocation}
      className="bg-surface-container rounded-2xl border border-outline-variant p-5 sm:p-6 shadow-sm flex flex-col gap-gutter-md"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-primary" aria-hidden="true" />
            <h2 className="font-headline text-headline-sm text-primary">
              Exact Stall Location &amp; Live Map (2 km Zone)
            </h2>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Stand at your stall and tap <strong>Use My Current GPS</strong> (or tap/drag the pin on the map) — updates Google Maps links, customer Contact map, and the {radiusKm} km delivery zone live.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 bg-surface-container-low border border-outline-variant hover:border-primary px-3.5 py-2 rounded-full font-label text-label-sm text-on-surface self-start md:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Location</span>
        </button>
      </div>

      {/* Interactive Owner Map + GPS Button */}
      <div className="relative w-full h-64 sm:h-72 rounded-xl overflow-hidden border border-outline-variant bg-surface-container-low">
        <div ref={mapContainerRef} className="w-full h-full z-0" />
        <button
          type="button"
          onClick={handleUseMyCurrentGps}
          disabled={gpsLoading}
          className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 bg-primary text-on-primary shadow-md px-4 py-2 rounded-full font-label text-label-sm font-bold hover:opacity-95 disabled:opacity-60"
        >
          <LocateFixed className="w-4 h-4 text-accent" aria-hidden="true" />
          <span>{gpsLoading ? 'Getting GPS...' : 'Use My Current GPS'}</span>
        </button>
      </div>

      {gpsStatus && (
        <p role="status" className="font-body text-label-sm text-primary font-semibold">
          {gpsStatus}
        </p>
      )}

      {/* Editable Location Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="font-label text-label-sm text-on-surface">Stall Name</label>
          <input
            type="text"
            required
            value={draft.stallName}
            onChange={(e) => setDraft((prev) => ({ ...prev, stallName: e.target.value }))}
            className="rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="font-label text-label-sm text-on-surface">Landmark</label>
          <input
            type="text"
            value={draft.landmark}
            onChange={(e) => setDraft((prev) => ({ ...prev, landmark: e.target.value }))}
            className="rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2 flex flex-col gap-1">
          <label className="font-label text-label-sm text-on-surface">
            Full Street Address (Shown to Customers)
          </label>
          <input
            type="text"
            required
            value={draft.streetAddress}
            onChange={(e) => setDraft((prev) => ({ ...prev, streetAddress: e.target.value }))}
            className="rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2 flex flex-col gap-1">
          <label className="font-label text-label-sm text-on-surface">
            Nearby Delivery Coverage Areas (2 km Label)
          </label>
          <input
            type="text"
            value={draft.deliveryCoverageAreas}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, deliveryCoverageAreas: e.target.value }))
            }
            className="rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="font-mono text-label-sm text-on-surface-variant">
          Exact Pin: {Number(draft.lat).toFixed(5)}, {Number(draft.lng).toFixed(5)}
        </span>
        <button
          type="submit"
          className="inline-flex items-center gap-2 bg-primary text-on-primary px-6 py-2.5 rounded-full font-label text-label-md font-bold hover:opacity-95"
        >
          <Save className="w-4 h-4 text-accent" aria-hidden="true" />
          <span>Save Exact Stall Location Live</span>
        </button>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="bg-primary-container text-on-primary-container rounded-lg px-4 py-2.5 flex items-center gap-2 font-label text-label-sm"
        >
          <Check className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}
    </form>
  );
}
