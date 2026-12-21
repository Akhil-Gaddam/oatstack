import { Link } from 'react-router-dom';
import { Clock, MapPin, ShoppingBag, Store } from 'lucide-react';
import { useStore } from '../context/StoreContext';

/**
 * Shared card displayed on cart/checkout/pay routes when online ordering
 * is paused (Showcase Mode) OR outside stall operating timings.
 */
export default function ShowcaseNoticeCard({ title }) {
  const { stallLocation, formattedHoursRange, closedReason, closedMessage } = useStore();

  const resolvedTitle =
    title ||
    (closedReason === 'manual'
      ? 'Stall Currently Closed'
      : closedReason === 'outside_hours'
        ? `Closed Outside Timings (${formattedHoursRange})`
        : 'Offline Stall Only Right Now');

  const subtitle =
    closedReason === 'manual'
      ? `${closedMessage} Our stall & online ordering are currently closed. Check our Menu, Timings (${formattedHoursRange}), and Location below!`
      : closedReason === 'outside_hours'
        ? `Our stall operates daily from ${formattedHoursRange}. Outside stall hours, only our Menu, Timings, and Stall Location are available — online ordering opens automatically at opening time.`
        : `Online ordering is paused right now. You can view our Menu, Prices, Nutrition, Timings (${formattedHoursRange}), and visit ${stallLocation.stallName} in person!`;

  return (
    <section className="max-w-3xl mx-auto px-page-margin py-section-lg">
      <div className="bg-surface-container rounded-2xl border border-outline-variant p-8 sm:p-12 text-center shadow-sm flex flex-col items-center gap-gutter-md">
        <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary-container text-primary">
          <Store className="w-7 h-7" aria-hidden="true" />
        </span>
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm font-bold">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Stall Timings: {formattedHoursRange}</span>
        </span>
        <h1 className="font-headline text-headline-md text-primary text-balance">
          {resolvedTitle}
        </h1>
        <p className="font-body text-body-md text-on-surface-variant max-w-prose text-pretty">
          {subtitle}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-2">
          <Link
            to="/menu"
            className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-full font-label text-label-lg hover:opacity-95"
          >
            <ShoppingBag className="w-4 h-4 text-accent" aria-hidden="true" />
            <span>Explore Menu</span>
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center gap-2 bg-surface-container-low text-primary border border-primary px-6 py-3 rounded-full font-label text-label-lg hover:bg-primary-container"
          >
            <MapPin className="w-4 h-4" aria-hidden="true" />
            <span>Stall Location &amp; Directions</span>
          </Link>
          <Link
            to="/orders"
            className="inline-flex items-center justify-center text-primary font-label text-label-md underline underline-offset-4 hover:text-accent"
          >
            View Past Orders
          </Link>
        </div>
      </div>
    </section>
  );
}
