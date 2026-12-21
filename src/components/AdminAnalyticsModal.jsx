import {
  Clock,
  Eye,
  Monitor,
  Phone,
  Repeat,
  RotateCcw,
  Smartphone,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const PAGE_LABELS = {
  home: 'Home Page',
  menu: 'Menu Page',
  product: 'Menu Item Details',
  cart: 'Cart',
  checkout: 'Checkout',
  orders: 'Your Orders',
  pay: 'Online Payment',
  about: 'About Us',
  contact: 'Contact & Stall Location',
  other: 'Other Pages',
};

export default function AdminAnalyticsModal({ isOpen, onClose }) {
  const { analytics, products, resetAnalytics } = useStore();

  if (!isOpen) return null;

  const pageEntries = Object.entries(analytics?.pageViews || {})
    .map(([key, count]) => ({
      key,
      label: PAGE_LABELS[key] || key,
      count: Number(count) || 0,
    }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);

  const productEntries = Object.entries(analytics?.productViews || {})
    .map(([id, count]) => {
      const match = products.find((p) => p.id === id);
      return {
        id,
        label: match ? match.name : id,
        count: Number(count) || 0,
      };
    })
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);

  const topPage = pageEntries[0] || null;
  const topProduct = productEntries[0] || null;
  const maxPageCount = topPage?.count || 1;
  const maxProductCount = topProduct?.count || 1;

  const visitorEntries = Object.values(analytics?.visitors || {})
    .filter((v) => v && typeof v === 'object')
    .sort((a, b) => (Number(b.lastSeenAtMs) || 0) - (Number(a.lastSeenAtMs) || 0));
  const repeatVisitorCount = visitorEntries.filter(
    (v) => (Number(v.visitCount) || 0) > 1
  ).length;
  const knownVisitorCount = visitorEntries.filter(
    (v) => Boolean(v.name?.trim() || v.phone?.trim())
  ).length;

  const handleReset = () => {
    if (
      window.confirm(
        'Reset all website visitor and page-view counts back to 0?'
      )
    ) {
      resetAnalytics();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-analytics-title"
      className="fixed inset-0 z-50 bg-on-surface/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface-container rounded-2xl border border-outline-variant shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline-variant">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary-container text-primary shrink-0">
              <Eye className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <h2
                id="admin-analytics-title"
                className="font-headline text-headline-sm text-primary"
              >
                Website Views &amp; Most Seen
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Live counts from customers clicking your website link (admin visits are excluded).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close site views summary"
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* 3 Top Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-primary-container/50 rounded-xl border border-primary/25 p-4 flex flex-col gap-1">
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-primary">
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Unique Visitors</span>
            </span>
            <span className="font-mono text-headline-sm font-bold text-primary tabular-nums">
              {analytics?.uniqueVisitors || 0}
            </span>
            <span className="font-body text-[11px] text-on-surface-variant">
              Distinct phones / browsers
            </span>
          </div>

          <div className="bg-accent-container/45 rounded-xl border border-accent/30 p-4 flex flex-col gap-1">
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-accent-container">
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
              <span>Total Link Visits</span>
            </span>
            <span className="font-mono text-headline-sm font-bold text-primary tabular-nums">
              {analytics?.totalVisits || 0}
            </span>
            <span className="font-body text-[11px] text-on-surface-variant">
              Times site link was opened
            </span>
          </div>

          <div className="bg-surface-container-low rounded-xl border border-outline-variant p-4 flex flex-col gap-1">
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
              <Eye className="w-4 h-4" aria-hidden="true" />
              <span>Total Page Views</span>
            </span>
            <span className="font-mono text-headline-sm font-bold text-primary tabular-nums">
              {analytics?.totalPageViews || 0}
            </span>
            <span className="font-body text-[11px] text-on-surface-variant">
              All pages viewed combined
            </span>
          </div>
        </div>

        {/* Highlighted Most Seen Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-surface-container-low rounded-xl border border-outline-variant p-4 flex flex-col gap-1">
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-accent font-bold">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Most Seen Page</span>
            </span>
            {topPage ? (
              <>
                <span className="font-title text-title-md text-primary font-bold">
                  {topPage.label}
                </span>
                <span className="font-mono text-label-sm text-on-surface-variant">
                  {topPage.count} {topPage.count === 1 ? 'view' : 'views'}
                </span>
              </>
            ) : (
              <span className="font-body text-body-sm text-on-surface-variant">
                No visits recorded yet
              </span>
            )}
          </div>

          <div className="bg-surface-container-low rounded-xl border border-outline-variant p-4 flex flex-col gap-1">
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-primary font-bold">
              <Sparkles className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>Most Seen Menu Item</span>
            </span>
            {topProduct ? (
              <>
                <span className="font-title text-title-md text-primary font-bold truncate">
                  {topProduct.label}
                </span>
                <span className="font-mono text-label-sm text-on-surface-variant">
                  {topProduct.count} {topProduct.count === 1 ? 'view' : 'views'}
                </span>
              </>
            ) : (
              <span className="font-body text-body-sm text-on-surface-variant">
                No item views recorded yet
              </span>
            )}
          </div>
        </div>

        {/* Page Views Breakdown */}
        <div className="flex flex-col gap-2">
          <h3 className="font-title text-title-md text-primary font-bold">
            Pages Viewed Most
          </h3>
          {pageEntries.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              Once customers open your website link, page-by-page counts will appear here automatically.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {pageEntries.map((entry) => (
                <div key={entry.key} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-body-sm">
                    <span className="font-label text-on-surface">{entry.label}</span>
                    <span className="font-mono text-primary font-semibold tabular-nums">
                      {entry.count}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{
                        width: `${Math.max(4, Math.round((entry.count / maxPageCount) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Menu Item Views Breakdown */}
        <div className="flex flex-col gap-2">
          <h3 className="font-title text-title-md text-primary font-bold">
            Menu Items Viewed Most
          </h3>
          {productEntries.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              When customers click into individual menu items, the most viewed items will rank here.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {productEntries.map((entry) => (
                <div key={entry.id} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-body-sm">
                    <span className="font-label text-on-surface truncate pr-2">
                      {entry.label}
                    </span>
                    <span className="font-mono text-accent font-semibold tabular-nums shrink-0">
                      {entry.count}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{
                        width: `${Math.max(
                          4,
                          Math.round((entry.count / maxProductCount) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Visitors & Repeat Activity */}
        <div className="flex flex-col gap-2.5 pt-2 border-t border-outline-variant">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-title text-title-md text-primary font-bold flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>Visitors &amp; Repeat Activity</span>
            </h3>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-[11px] font-semibold">
                {knownVisitorCount} Known
              </span>
              <span className="px-2 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-[11px] font-semibold">
                {repeatVisitorCount} Repeat
              </span>
            </div>
          </div>

          <p className="font-body text-[11px] text-on-surface-variant leading-relaxed">
            Anonymous link clicks appear as <strong>Guest #ID</strong> (browsers never share a stranger&apos;s real name automatically). Once a visitor enters their name or phone during an order, order lookup, review, or feedback, their profile updates automatically.
          </p>

          {visitorEntries.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant bg-surface-container-low rounded-xl border border-outline-variant p-3">
              No individual visitor profiles recorded yet. Profiles will appear here as soon as customers open your link.
            </p>
          ) : (
            <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
              {visitorEntries.map((visitor) => {
                const isKnown = Boolean(visitor.name?.trim() || visitor.phone?.trim());
                const visitCount = Math.max(1, Number(visitor.visitCount) || 1);
                const pageViewCount = Math.max(1, Number(visitor.pageViewCount) || 1);
                const isRepeat = visitCount > 1;
                const isMobile = visitor.device === 'Mobile';
                const lastPageLabel = PAGE_LABELS[visitor.lastPage] || visitor.lastPage || 'Website';
                const lastSeenText = visitor.lastSeenAtMs
                  ? new Date(visitor.lastSeenAtMs).toLocaleString()
                  : 'Just now';
                const firstSeenText = visitor.firstSeenAtMs
                  ? new Date(visitor.firstSeenAtMs).toLocaleDateString()
                  : '';

                return (
                  <div
                    key={visitor.id || visitor.label}
                    className={`rounded-xl border p-3 flex flex-col gap-1.5 ${
                      isKnown
                        ? 'bg-primary-container/25 border-primary/30'
                        : 'bg-surface-container-low border-outline-variant'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-title text-body-sm font-bold text-primary truncate">
                          {visitor.name?.trim() || visitor.label || 'Guest Visitor'}
                        </span>
                        {isKnown && (
                          <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary font-label text-[10px] font-bold uppercase tracking-wide shrink-0">
                            Known Customer
                          </span>
                        )}
                        {isRepeat && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent text-on-accent font-label text-[10px] font-bold shrink-0">
                            <Repeat className="w-3 h-3" aria-hidden="true" />
                            <span>Repeat Visitor ({visitCount}x)</span>
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label text-[10px] shrink-0">
                        {isMobile ? (
                          <Smartphone className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <Monitor className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>{visitor.device || 'Device'}</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-body text-on-surface-variant">
                      {visitor.phone?.trim() && (
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-primary">
                          <Phone className="w-3 h-3" aria-hidden="true" />
                          <span>{visitor.phone}</span>
                        </span>
                      )}
                      {isKnown && visitor.label && (
                        <span className="font-mono text-[10px] text-on-surface-variant">
                          ({visitor.label})
                        </span>
                      )}
                      <span className="font-semibold text-on-surface">
                        {visitCount} {visitCount === 1 ? 'visit' : 'visits'} · {pageViewCount}{' '}
                        {pageViewCount === 1 ? 'page view' : 'page views'}
                      </span>
                      <span>
                        Last page: <strong className="text-on-surface">{lastPageLabel}</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-on-surface-variant pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        <span>Last seen: {lastSeenText}</span>
                      </span>
                      {firstSeenText && <span>First seen: {firstSeenText}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-outline-variant flex flex-wrap items-center justify-between gap-2">
          <span className="font-body text-label-sm text-on-surface-variant">
            {analytics?.lastVisitedAtMs
              ? `Last visit: ${new Date(analytics.lastVisitedAtMs).toLocaleString()}`
              : 'Waiting for first customer visit'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-outline-variant hover:border-error text-on-surface-variant hover:text-error font-label text-label-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Stats</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-sm font-bold hover:opacity-95"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
