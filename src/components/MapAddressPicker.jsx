import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Check, LocateFixed, MapPin, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { STORE_CONFIG } from '../data/products';
import { checkStallDeliveryRadius, reverseGeocodeCoords } from '../utils/distance';

function createPinIcon(colorHex, labelText) {
  return L.divIcon({
    className: 'oat-stack-map-pin',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);pointer-events:none;">
      <span style="background:${colorHex};color:#fff;font-family:Lato,sans-serif;font-size:11px;font-weight:700;padding:3px 8px;border-radius:9999px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.28);border:2px solid #fff;">${labelText}</span>
      <span style="width:12px;height:12px;border-radius:9999px;background:${colorHex};border:2px solid #fff;box-shadow:0 2px 4px rgba(0,0,0,0.3);margin-top:2px;"></span>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export default function MapAddressPicker({
  isOpen,
  initialCoords = null,
  onClose,
  onConfirmLocation,
  onSwitchToPickup,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const customerMarkerRef = useRef(null);
  const lookupAbortRef = useRef(null);

  const { stallLocation } = useStore();
  const stallLat = stallLocation.lat;
  const stallLng = stallLocation.lng;
  const radiusKm = Number(STORE_CONFIG.deliveryRadiusKm) || 2;

  const [pinState, setPinState] = useState({
    lat: initialCoords?.lat || stallLat,
    lng: initialCoords?.lng || stallLng,
    distanceKm: 0,
    withinRadius: true,
    addressText: stallLocation.streetAddress,
    loading: false,
  });
  const [gpsLoading, setGpsLoading] = useState(false);

  const updatePinLocation = async (nextLat, nextLng) => {
    const stats = checkStallDeliveryRadius(nextLat, nextLng, stallLocation);
    setPinState((prev) => ({
      ...prev,
      lat: nextLat,
      lng: nextLng,
      distanceKm: stats.distanceKm,
      withinRadius: stats.withinRadius,
      loading: true,
    }));

    if (lookupAbortRef.current) {
      lookupAbortRef.current.abort();
    }
    const controller = new AbortController();
    lookupAbortRef.current = controller;

    try {
      const geo = await reverseGeocodeCoords(nextLat, nextLng, controller.signal, stallLocation);
      setPinState({
        lat: nextLat,
        lng: nextLng,
        distanceKm: geo.distanceKm,
        withinRadius: geo.withinRadius,
        addressText: geo.addressText,
        loading: false,
      });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setPinState((prev) => ({ ...prev, loading: false }));
      }
    }
  };

  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) return undefined;

    const startLat = initialCoords?.lat || stallLat;
    const startLng = initialCoords?.lng || stallLng;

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

    // Draw 2 km delivery zone circle around Biodiversity Park stall
    L.circle([stallLat, stallLng], {
      radius: radiusKm * 1000,
      color: '#234C36',
      weight: 2,
      dashArray: '6 4',
      fillColor: '#BFEDCF',
      fillOpacity: 0.22,
    }).addTo(map);

    // Fixed Stall Marker
    L.marker([stallLat, stallLng], {
      icon: createPinIcon('#234C36', stallLocation.stallName || 'OAT STACK Stall'),
      interactive: false,
    }).addTo(map);

    // Draggable Customer Delivery Marker
    const customerMarker = L.marker([startLat, startLng], {
      icon: createPinIcon('#D98232', 'Drop Delivery Pin'),
      draggable: true,
    }).addTo(map);
    customerMarkerRef.current = customerMarker;

    customerMarker.on('dragend', () => {
      const pos = customerMarker.getLatLng();
      updatePinLocation(pos.lat, pos.lng);
    });

    map.on('click', (event) => {
      const { lat, lng } = event.latlng;
      customerMarker.setLatLng([lat, lng]);
      updatePinLocation(lat, lng);
    });

    updatePinLocation(startLat, startLng);

    // Fix Leaflet tile render inside modal after mount transition
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(resizeTimer);
      if (lookupAbortRef.current) {
        lookupAbortRef.current.abort();
      }
      map.remove();
      mapInstanceRef.current = null;
      customerMarkerRef.current = null;
    };
  }, [isOpen, initialCoords?.lat, initialCoords?.lng, stallLat, stallLng, radiusKm]);

  const handleLocateMe = () => {
    if (!navigator?.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const { latitude, longitude } = pos.coords;
        if (customerMarkerRef.current && mapInstanceRef.current) {
          customerMarkerRef.current.setLatLng([latitude, longitude]);
          mapInstanceRef.current.setView([latitude, longitude], 15, { animate: true });
        }
        updatePinLocation(latitude, longitude);
      },
      () => {
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-picker-title"
      className="fixed inset-0 z-50 bg-on-surface/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-surface-container rounded-2xl border border-outline-variant shadow-xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <h3 id="map-picker-title" className="font-headline text-title-lg text-primary">
              Choose Delivery Location on Map
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Tap anywhere inside the green {radiusKm} km circle or drag the orange pin.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close map picker"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Interactive Leaflet Map */}
        <div className="relative w-full h-72 sm:h-80 bg-surface-container-low">
          <div ref={mapContainerRef} className="w-full h-full z-0" />
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={gpsLoading}
            className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 bg-surface-container text-primary border border-primary/30 shadow-md px-3.5 py-2 rounded-full font-label text-label-sm hover:bg-primary-container disabled:opacity-60"
          >
            <LocateFixed className="w-4 h-4 text-accent" aria-hidden="true" />
            <span>{gpsLoading ? 'Locating...' : 'Use My GPS'}</span>
          </button>
        </div>

        {/* Selected Pin Info & Footer */}
        <div className="p-5 flex flex-col gap-3 border-t border-outline-variant bg-surface-container">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm ${
                pinState.withinRadius
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-error/10 text-error'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {pinState.distanceKm} km from stall ·{' '}
                {pinState.withinRadius
                  ? `Within ${radiusKm} km delivery zone`
                  : `Outside ${radiusKm} km radius`}
              </span>
            </span>
          </div>

          <div className="bg-surface-container-low rounded-lg border border-outline-variant p-3 font-body text-body-sm text-on-surface">
            {pinState.loading ? (
              <span className="text-on-surface-variant">Looking up address for pinned spot...</span>
            ) : (
              <span>{pinState.addressText}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full border border-outline-variant font-label text-label-md text-on-surface hover:border-primary"
            >
              Cancel
            </button>
            {!pinState.withinRadius && typeof onSwitchToPickup === 'function' ? (
              <button
                type="button"
                onClick={onSwitchToPickup}
                className="px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md hover:opacity-95"
              >
                Switch to Free Stall Pickup
              </button>
            ) : (
              <button
                type="button"
                disabled={!pinState.withinRadius || pinState.loading}
                onClick={() => onConfirmLocation(pinState)}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Confirm Selected Location</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
