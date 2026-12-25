import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Camera,
  ChevronDown,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Store,
} from 'lucide-react';
import FeedbackForm from '../components/FeedbackForm';
import ReviewForm from '../components/ReviewForm';
import StarRating from '../components/StarRating';
import {
  getReviewHighlights,
  getReviewProductIds,
  useReviews,
} from '../context/ReviewContext';
import { useStore } from '../context/StoreContext';
import {
  STORE_CONFIG,
  getGoogleMapsDirectionsUrl,
  getGoogleMapsEmbedUrl,
} from '../data/products';

const FAQS = [
  {
    q: 'How do I place an order for local delivery?',
    a: 'Add your favorite bowls or build a custom stack, go to Checkout, enter your delivery address (within 2 km of our stall), choose Pay Online (UPI / QR) or Pay on Delivery, and tap Place Order. Track live updates directly in Your Orders.',
    defaultOpen: true,
  },
  {
    q: 'Are all OAT STACK bowls vegetarian?',
    a: 'Yes, 100% of our bowls, protein bases, and toppings are vegetarian. We also offer plant-based pea protein and coconut milk options daily.',
    defaultOpen: false,
  },
  {
    q: 'Can I customize toppings or swap bases?',
    a: 'Absolutely! You can select your portion size and add extra nut butters, seeds, cacao nibs, or fresh fruit directly on each product page or in our Bowl Builder.',
    defaultOpen: false,
  },
  {
    q: 'Do you accept bulk or office breakfast orders?',
    a: 'Yes! Message us on WhatsApp or send us a note in the Feedback & Bulk Query form below at least a day in advance for team orders of 10+ bowls.',
    defaultOpen: false,
  },
];

export default function Contact() {
  const {
    isStallOpen,
    hoursBadge,
    formattedHoursRange,
    closedMessage,
    products,
    stallLocation,
    brandProfile,
  } = useStore();
  const waHref = `https://wa.me/${String(brandProfile.whatsappNumber || '').replace(/[^\d]/g, '')}`;
  const telHref = `tel:${String(brandProfile.phoneDisplay || '').replace(/[^+\d]/g, '')}`;
  const mapsEmbedUrl = getGoogleMapsEmbedUrl(stallLocation);
  const mapsDirectionsUrl = getGoogleMapsDirectionsUrl(stallLocation);

  const [mapLoaded, setMapLoaded] = useState(false);
  const { hash } = useLocation();
  const { reviews, overallStats } = useReviews();

  useEffect(() => {
    if (hash === '#private-feedback' || hash === '#feedback') {
      const targetId = hash === '#private-feedback' ? 'private-feedback' : 'feedback';
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [hash]);

  return (
    <div>
      {/* Page Heading */}
      <section className="max-w-7xl mx-auto px-page-margin pt-section-sm lg:pt-section-lg pb-gutter-xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div className="flex flex-col items-start gap-gutter-sm">
            <span
              role="status"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary-container"
            >
              <span
                className="inline-block w-2.5 h-2.5 rounded-full bg-success"
                aria-hidden="true"
              />
              <span className="text-label-md">Visit Our Stall · Say Hello</span>
            </span>

            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-primary text-balance">
              Come Find Your Stack
            </h1>

            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Stop by our morning stall for fresh protein oats and fruit bowls, or message us directly on WhatsApp.
            </p>
          </div>

          <span className="inline-flex items-center gap-2 font-body text-body-sm text-on-surface-variant bg-surface-container-low border border-outline-variant px-4 py-2 rounded-full">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                isStallOpen ? 'bg-success' : 'bg-error'
              }`}
              aria-hidden="true"
            />
            <span>{hoursBadge}</span>
          </span>
        </div>
      </section>

      {/* Stall Location, Live Google Maps & Opening Hours */}
      <section className="max-w-7xl mx-auto px-page-margin pb-section-sm lg:pb-section-lg">
        <div className="bg-surface-container rounded-xl border border-outline-variant shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Live Configurable Google Maps Embed (Left 7 cols) */}
          <div className="lg:col-span-7 relative min-h-[380px] bg-surface-container-low flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-outline-variant">
            {!mapLoaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-container-low z-10 p-6 text-center">
                <MapPin className="w-8 h-8 text-primary animate-pulse" aria-hidden="true" />
                <p className="font-label text-label-md text-primary">
                  Loading Google Maps for {stallLocation.stallName}...
                </p>
              </div>
            )}

            <iframe
              title={`Google Maps location for ${stallLocation.stallName}`}
              src={mapsEmbedUrl}
              onLoad={() => setMapLoaded(true)}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full min-h-[380px] border-0"
              allowFullScreen
            />

            <div className="bg-surface-container/95 border-t border-outline-variant px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-body-sm text-on-surface-variant">
              <span>Landmark: {stallLocation.landmark}</span>
              <span className="font-mono text-label-md text-primary">
                Pin: {stallLocation.coordinatesLabel}
              </span>
            </div>
          </div>

          {/* Address, Opening Hours & Get Directions (Right 5 cols) */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-sm text-primary">
                  Stall Location
                </h2>
                <div className="flex items-start gap-3 pt-1">
                  <Store className="w-5 h-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <span className="font-title text-title-md text-on-surface">
                      {stallLocation.stallName}
                    </span>
                    <span className="font-body text-body-md text-on-surface-variant text-pretty">
                      {stallLocation.streetAddress}
                    </span>
                  </div>
                </div>
              </div>

              {/* Stall Preview Thumbnail */}
              <div className="rounded-lg overflow-hidden border border-outline-variant aspect-[16/9] bg-surface-container-high">
                <img
                  src={brandProfile.stallImage}
                  alt={`${brandProfile.brandName} stall exterior`}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Opening Hours */}
              <div className="flex flex-col gap-gutter-xs pt-gutter-md border-t border-outline-variant">
                <h2 className="font-headline text-headline-sm text-primary">
                  Opening Hours
                </h2>
                <div className="flex flex-col gap-2 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-body text-body-md text-on-surface">
                      Monday – Sunday (Daily)
                    </span>
                    <span className="font-mono text-mono-md text-primary tabular-nums">
                      {formattedHoursRange}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-body text-body-md text-on-surface">
                        Local Delivery Zone
                      </span>
                      <span className="font-mono text-mono-md text-primary tabular-nums">
                        Within {STORE_CONFIG.deliveryRadiusKm} km radius
                      </span>
                    </div>
                    <p className="font-body text-label-sm text-on-surface-variant">
                      {stallLocation.deliveryCoverageAreas}
                    </p>
                  </div>
                  {!isStallOpen && closedMessage && (
                    <p className="font-body text-body-sm text-error">
                      {closedMessage}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Get Directions Button */}
            <div className="pt-gutter-sm">
              <a
                href={mapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-accent text-on-accent px-6 py-3.5 rounded-full font-body transition-transform duration-state-change ease-state-change hover:opacity-95 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Navigation className="w-5 h-5" aria-hidden="true" />
                <span className="text-label-lg">Get Directions</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Contact Channels (WhatsApp, Phone, Instagram) */}
      <section className="max-w-7xl mx-auto px-page-margin pb-section-sm lg:pb-section-lg">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {/* WhatsApp Card */}
          <article className="bg-surface-container rounded-xl border border-outline-variant p-6 shadow-sm flex flex-col justify-between gap-gutter-md h-full">
            <div className="flex flex-col gap-gutter-sm">
              <span
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary-container text-on-primary-container"
                aria-hidden="true"
              >
                <MessageCircle className="w-5 h-5" />
              </span>
              <h2 className="font-title text-title-lg text-primary">WhatsApp Us</h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Fastest way to check stall stock, customize bowls, or ask about 2 km delivery.
              </p>
              <p className="font-mono text-mono-md text-primary tabular-nums">
                {brandProfile.phoneDisplay}
              </p>
            </div>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-5 py-3 rounded-full font-body hover:opacity-95 transition-opacity"
            >
              <span className="text-label-lg">Message on WhatsApp</span>
            </a>
          </article>

          {/* Phone Card */}
          <article className="bg-surface-container rounded-xl border border-outline-variant p-6 shadow-sm flex flex-col justify-between gap-gutter-md h-full">
            <div className="flex flex-col gap-gutter-sm">
              <span
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-accent-container text-on-accent-container"
                aria-hidden="true"
              >
                <Phone className="w-5 h-5" />
              </span>
              <h2 className="font-title text-title-lg text-primary">Call the Stall</h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Speak directly with our counter team during opening hours.
              </p>
              <p className="font-mono text-mono-md text-primary tabular-nums">
                {brandProfile.phoneDisplay}
              </p>
            </div>
            <a
              href={telHref}
              className="inline-flex items-center justify-center gap-2 bg-surface-container text-primary border border-primary px-5 py-3 rounded-full font-body hover:bg-primary-container transition-colors"
            >
              <span className="text-label-lg">Call Now</span>
            </a>
          </article>

          {/* Instagram Card */}
          <article className="bg-surface-container rounded-xl border border-outline-variant p-6 shadow-sm flex flex-col justify-between gap-gutter-md h-full">
            <div className="flex flex-col gap-gutter-sm">
              <span
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary-container text-on-primary-container"
                aria-hidden="true"
              >
                <Camera className="w-5 h-5" />
              </span>
              <h2 className="font-title text-title-lg text-primary">
                Follow on Instagram
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Daily seasonal toppings, stall updates, and morning bowl drops.
              </p>
              <p className="font-mono text-mono-md text-primary">
                {brandProfile.instagramHandle}
              </p>
            </div>
            <a
              href={brandProfile.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-surface-container text-primary border border-primary px-5 py-3 rounded-full font-body hover:bg-primary-container transition-colors"
            >
              <span className="text-label-lg">Visit Instagram</span>
            </a>
          </article>
        </div>
      </section>

      {/* Customer Reviews & Always-Open Write a Review */}
      <section
        id="feedback"
        className="bg-surface-container-low border-t border-outline-variant py-section-sm lg:py-section-lg"
      >
        <div className="max-w-7xl mx-auto px-page-margin flex flex-col gap-gutter-xl">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <StarRating value={overallStats.average || 5} size="sm" />
                <span className="font-mono text-label-md text-primary tabular-nums">
                  {overallStats.average || '5.0'} / 5 · {overallStats.count}{' '}
                  {overallStats.count === 1 ? 'Review' : 'Reviews'}
                </span>
              </div>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
                Customer Reviews &amp; Feedback
              </h2>
              <p className="font-body text-body-md text-on-surface-variant max-w-prose">
                See what customers say about our bowls and snacks, and add your own review right below.
              </p>
            </div>
          </div>

          {/* Existing Reviews First */}
          {reviews.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              {reviews.slice(0, 6).map((rev) => {
                const reviewHighlights = getReviewHighlights(rev);
                const itemIds = getReviewProductIds(rev);
                return (
                  <article
                    key={rev.id}
                    className="bg-surface-container rounded-xl border border-outline-variant p-5 shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <StarRating value={rev.rating} size="sm" />
                        <span className="font-mono text-label-sm text-primary tabular-nums">
                          {rev.rating}/5
                        </span>
                      </div>
                      {reviewHighlights.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {reviewHighlights.map((tag) => (
                            <span
                              key={tag}
                              className="font-label text-label-sm text-on-primary-container bg-primary-container px-2.5 py-0.5 rounded-full"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="font-body text-body-sm text-on-surface text-pretty">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>

                    <div className="flex flex-col gap-1.5 pt-2 border-t border-outline-variant">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="font-title text-title-md text-primary">
                          {rev.author}
                        </strong>
                        <span className="font-body text-label-sm text-on-surface-variant">
                          {rev.role}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {itemIds.map((pid) => {
                          if (pid === 'general') {
                            return (
                              <span
                                key={pid}
                                className="font-label text-label-sm text-on-surface-variant bg-surface-container-low border border-outline-variant px-2 py-0.5 rounded-full"
                              >
                                General Stall Experience
                              </span>
                            );
                          }
                          const prod = products.find((p) => p.id === pid);
                          if (!prod) return null;
                          return (
                            <Link
                              key={pid}
                              to={`/product/${prod.id}`}
                              className="font-label text-label-sm text-primary bg-surface-container-low border border-outline-variant hover:border-primary px-2 py-0.5 rounded-full"
                            >
                              {prod.name}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Always-Visible Write a Review Block Below Existing Reviews */}
          <ReviewForm
            title="Write a Review"
            subtitle="Select all items you ordered — every selected menu item automatically gets your star rating."
          />
        </div>
      </section>

      {/* Private Feedback (Owner Only) & FAQs */}
      <section
        id="private-feedback"
        className="border-t border-outline-variant py-section-sm lg:py-section-lg"
      >
        <div className="max-w-7xl mx-auto px-page-margin grid grid-cols-1 lg:grid-cols-12 items-start gap-gutter-xl">
          {/* Private Feedback to Stall Owner (Left 7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <FeedbackForm />
          </div>

          {/* Frequently Asked Questions (Right 5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-headline-sm text-primary">
                Frequently Asked Questions
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Quick answers before you visit or order.
              </p>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {FAQS.map((faq) => (
                <details
                  key={faq.q}
                  open={faq.defaultOpen}
                  className="bg-surface-container rounded-lg border border-outline-variant p-5 group"
                >
                  <summary className="flex items-center justify-between gap-2 cursor-pointer list-none font-title text-title-md text-primary">
                    <span>{faq.q}</span>
                    <ChevronDown
                      className="w-5 h-5 text-primary shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="font-body text-body-sm text-on-surface-variant pt-3 text-pretty">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
