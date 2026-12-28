import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  ImagePlus,
  MessageCircle,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const PHOTO_SLOTS = [
  { key: 'heroImage', label: 'Home Hero Photo', defaultPath: '/images/hero_protein_oats.jpg' },
  { key: 'buildBowlImage', label: 'Build Your Bowl Photo', defaultPath: '/images/build_bowl_visual.jpg' },
  { key: 'stallImage', label: 'Stall Location Photo', defaultPath: '/images/stall_location.jpg' },
  { key: 'aboutHeroImage', label: 'About Us Hero Photo', defaultPath: '/images/about_lifestyle_hero.jpg' },
];

function compressUploadedImage(file, maxSize, quality, callback) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      callback(canvas.toDataURL('image/jpeg', quality));
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

export default function AdminBrandSettings() {
  const { brandProfile, updateBrandProfile, resetBrandProfile } = useStore();
  const [draft, setDraft] = useState(brandProfile);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setDraft(brandProfile);
  }, [brandProfile]);

  const handleSave = (event) => {
    event.preventDefault();
    updateBrandProfile(draft);
    setSavedNotice('Brand, Logo, WhatsApp, Instagram & Website Photos updated live for all customers!');
    setTimeout(() => setSavedNotice(''), 3000);
  };

  const handleReset = () => {
    if (
      window.confirm(
        'Reset Brand Name, Logo, Contact Info, Instagram, and Photos back to defaults?'
      )
    ) {
      resetBrandProfile();
      setSavedNotice('Brand & contact settings restored to defaults.');
      setTimeout(() => setSavedNotice(''), 2500);
    }
  };

  const handleUploadSlot = (slotKey, maxSize = 640) => (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    compressUploadedImage(file, maxSize, 0.74, (dataUrl) => {
      setDraft((prev) => ({ ...prev, [slotKey]: dataUrl }));
    });
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-surface-container rounded-2xl border border-outline-variant p-5 sm:p-6 shadow-sm flex flex-col gap-gutter-lg"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" aria-hidden="true" />
            <h2 className="font-headline text-headline-sm text-primary">
              Brand, Logo, Contact, Instagram &amp; Site Photos
            </h2>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Update WhatsApp, Phone, Email, Instagram, Logo, or Site Photos right here — changes update live on every customer&apos;s phone without editing code.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 bg-surface-container-low border border-outline-variant hover:border-primary px-3.5 py-2 rounded-full font-label text-label-sm text-on-surface self-start md:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Defaults</span>
        </button>
      </div>

      {/* Brand Identity & Logo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="flex flex-col gap-1">
          <label className="font-label text-label-sm text-on-surface">Brand Name</label>
          <input
            type="text"
            required
            value={draft.brandName}
            onChange={(e) => setDraft((prev) => ({ ...prev, brandName: e.target.value }))}
            className="rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-label text-label-sm text-on-surface">Tagline</label>
          <input
            type="text"
            value={draft.tagline}
            onChange={(e) => setDraft((prev) => ({ ...prev, tagline: e.target.value }))}
            className="rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface">Stall Logo Image</span>
          <div className="flex flex-wrap items-center gap-2.5">
            {draft.logoUrl && (
              <img
                src={draft.logoUrl}
                alt="Custom stall logo preview"
                className="w-10 h-10 rounded-full object-cover border border-outline-variant bg-white"
              />
            )}
            <label className="cursor-pointer inline-flex items-center gap-1.5 bg-surface-container-low border border-outline-variant hover:border-primary px-3.5 py-2 rounded-full font-label text-label-sm text-primary">
              <ImagePlus className="w-4 h-4" aria-hidden="true" />
              <span>{draft.logoUrl ? 'Change Logo' : 'Upload Logo'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadSlot('logoUrl', 240)}
                className="sr-only"
              />
            </label>
            {draft.logoUrl && (
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, logoUrl: '' }))}
                className="inline-flex items-center gap-1 text-error font-label text-label-sm hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Use Icon</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* WhatsApp, Phone, Email & Instagram */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-outline-variant">
        <div className="flex flex-col gap-1">
          <label className="font-label text-label-sm text-on-surface">
            WhatsApp Number (Country Code + Digits)
          </label>
          <input
            type="text"
            required
            value={draft.whatsappNumber}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, whatsappNumber: e.target.value }))
            }
            placeholder="917981631052"
            className="rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2 font-mono text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-label text-label-sm text-on-surface">
            Display Phone / Call Number
          </label>
          <input
            type="text"
            required
            value={draft.phoneDisplay}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, phoneDisplay: e.target.value }))
            }
            placeholder="+91 79816 31052"
            className="rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2 font-mono text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-label text-label-sm text-on-surface">Support Email</label>
          <input
            type="email"
            value={draft.email}
            onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
            placeholder="hello@oatstack.co"
            className="rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-label text-label-sm text-on-surface">
            Instagram Handle
          </label>
          <input
            type="text"
            value={draft.instagramHandle}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, instagramHandle: e.target.value }))
            }
            placeholder="@oatstack.co"
            className="rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2 font-mono text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1">
          <label className="font-label text-label-sm text-on-surface">
            Owner Login Email (for Admin OTP Login)
          </label>
          <input
            type="email"
            value={draft.ownerEmail || ''}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, ownerEmail: e.target.value }))
            }
            placeholder="your-personal-email@gmail.com"
            className="rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
          <span className="text-[11px] font-body text-on-surface-variant">
            Used only for Owner Dashboard OTP login (not shown publicly to customers).
          </span>
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1">
          <label className="font-label text-label-sm text-on-surface">
            Instagram Page URL
          </label>
          <input
            type="url"
            value={draft.instagramUrl}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, instagramUrl: e.target.value }))
            }
            placeholder="https://instagram.com/yourhandle"
            className="rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Site Photos (Home Hero, Bowl Builder, Stall Photo, About Photo) */}
      <div className="pt-2 border-t border-outline-variant flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-primary" aria-hidden="true" />
          <span className="font-title text-title-md text-primary">
            Website Banner &amp; Section Photos
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PHOTO_SLOTS.map((slot) => (
            <div
              key={slot.key}
              className="bg-surface-container-low rounded-xl border border-outline-variant p-3 flex flex-col gap-2"
            >
              <span className="font-label text-label-sm text-primary font-semibold">
                {slot.label}
              </span>
              <div className="aspect-[4/3] rounded-lg overflow-hidden bg-surface-container border border-outline-variant">
                <img
                  src={draft[slot.key]}
                  alt={slot.label}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1 bg-primary text-on-primary px-3 py-1 rounded-full font-label text-[11px] hover:opacity-95">
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Change Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadSlot(slot.key, 640)}
                    className="sr-only"
                  />
                </label>
                {draft[slot.key] !== slot.defaultPath && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, [slot.key]: slot.defaultPath }))
                    }
                    className="font-label text-[11px] text-on-surface-variant hover:text-primary underline"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-variant">
        {savedNotice ? (
          <div
            role="status"
            className="bg-primary-container text-on-primary-container rounded-lg px-3.5 py-2 flex items-center gap-2 font-label text-label-sm"
          >
            <Check className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span>{savedNotice}</span>
          </div>
        ) : (
          <span className="font-body text-label-sm text-on-surface-variant">
            Updates sync automatically to every customer page.
          </span>
        )}

        <button
          type="submit"
          className="inline-flex items-center gap-2 bg-primary text-on-primary px-6 py-2.5 rounded-full font-label text-label-md font-bold hover:opacity-95"
        >
          <Save className="w-4 h-4 text-accent" aria-hidden="true" />
          <span>Save Brand, Contact &amp; Photos</span>
        </button>
      </div>
    </form>
  );
}
